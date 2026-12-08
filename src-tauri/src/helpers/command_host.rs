//! The background Liatir that runs the `liatir` commands of one Linux user.
//!
//! Every command hands its work to it over a Unix socket in Liatir's data folder, then prints what
//! it reports (`helpers::command_client`). It is the one process that writes the workspace files,
//! which is why Liatir takes its instance lock, so several commands can run at once without dropping
//! each other's Results. How many run at once is the frontend's decision
//! (`frontend/src/lib/headless/`); this module only carries commands and their output, and ends the
//! process when no command is left. See `.context/decisions/headless-cli-linux-only.md`.
//!
//! The conversation on the socket is one JSON line per message: the command's [`Request`], then the
//! host's [`Reply`] lines until `exit`.

use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::hash::{Hash, Hasher};
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};
use tauri::{AppHandle, Emitter};
use tokio::sync::mpsc;

/// The flag that starts a process as the background Liatir. Not part of the public grammar: only a
/// command starts it, with the arguments [`crate::bridge::headless::Launch::Host`] reads.
pub const HOST_FLAG: &str = "--command-host";

/// Tells the frontend that commands arrived or went away; it then takes them (`lia_headless_take`).
const CHANGED_EVENT: &str = "headless:changed";

/// Where a command finds the background Liatir.
pub fn socket_path(data_dir: &Path) -> PathBuf {
    data_dir.join("liatir.sock")
}

/// What the background Liatir and the tools it runs write outside a command's output.
pub fn log_path(data_dir: &Path) -> PathBuf {
    data_dir.join("command-host.log")
}

/// Liatir's data folder on Linux, found as Tauri finds it, for a command, which runs no Tauri.
pub fn linux_data_dir(identifier: &str) -> Option<PathBuf> {
    let base = std::env::var_os("XDG_DATA_HOME")
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .or_else(|| {
            std::env::var_os("HOME")
                .filter(|home| !home.is_empty())
                .map(|home| PathBuf::from(home).join(".local").join("share"))
        })?;
    Some(base.join(identifier))
}

/// Variables that differ between two terminals of the same person and change nothing a run does.
const SESSION_VARIABLES: &[&str] = &[
    "_", "PWD", "OLDPWD", "SHLVL", "TERM", "COLORTERM", "COLUMNS", "LINES", "PS1", "PS2", "PS4",
    "PROMPT_COMMAND", "SSH_CLIENT", "SSH_CONNECTION", "SSH_TTY", "SSH_AUTH_SOCK", "TMUX", "TMUX_PANE",
    "STY", "WINDOW", "WINDOWID", "GPG_TTY", "MAIL", "LS_COLORS", "LESSOPEN", "LESSCLOSE", "HISTFILE",
    "HISTSIZE", "HISTFILESIZE", "HISTCONTROL", "TERM_PROGRAM", "TERM_PROGRAM_VERSION", "VTE_VERSION",
    "XDG_SESSION_ID", "XDG_VTNR", "INVOCATION_ID", "JOURNAL_STREAM", "DISPLAY", "WAYLAND_DISPLAY",
    "XAUTHORITY",
    // Set by an AppImage at each launch: the folder it was typed in, and how it was named.
    "OWD", "ARGV0",
];

/// The program a background Liatir runs. An AppImage runs this process from a mount that is new at
/// each launch and ends with it, so there it is the AppImage file itself.
pub fn program() -> Option<PathBuf> {
    std::env::var_os("APPIMAGE").map(PathBuf::from).or_else(|| std::env::current_exe().ok())
}

/// What a command must share with the background Liatir to run in it: the same program, and the
/// same environment but for [`SESSION_VARIABLES`].
///
/// A run uses the environment of the process that runs it, such as the PATH a tool is found on. A
/// command typed with another environment therefore waits for a background Liatir of its own rather
/// than running with somebody else's: an unexplained difference in what ran is worse than waiting.
pub fn fingerprint() -> String {
    let variables = std::env::vars_os()
        .map(|(name, value)| (name.to_string_lossy().into_owned(), value.to_string_lossy().into_owned()));
    fingerprint_of(variables, program().as_deref())
}

fn fingerprint_of(variables: impl Iterator<Item = (String, String)>, program: Option<&Path>) -> String {
    let variables: Vec<(String, String)> = variables.collect();
    // An AppImage's mount folder, new at each launch, which its runtime also writes into variables
    // such as XDG_DATA_DIRS: the same AppImage must give the same fingerprint.
    let mount = variables.iter().find(|(name, value)| name == "APPDIR" && !value.is_empty()).map(|(_, value)| value.clone());
    let mut variables: Vec<(String, String)> = variables
        .into_iter()
        .filter(|(name, _)| !SESSION_VARIABLES.contains(&name.as_str()))
        .map(|(name, value)| match &mount {
            Some(mount) => (name, value.replace(mount.as_str(), "$APPDIR")),
            None => (name, value),
        })
        .collect();
    variables.sort();
    // Commands and the host are the same program, so the same hasher gives the same value.
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    env!("CARGO_PKG_VERSION").hash(&mut hasher);
    program.hash(&mut hasher);
    variables.hash(&mut hasher);
    format!("{:016x}", hasher.finish())
}

/// The first line a command sends.
#[derive(Debug, Serialize, Deserialize)]
pub struct Request {
    pub fingerprint: String,
    /// The command only reads what the background Liatir is doing, so its environment changes
    /// nothing and it never waits for another one.
    #[serde(default)]
    pub any_environment: bool,
    /// `LiatirHeadlessCommand`, handed to the frontend as it is.
    pub command: Value,
}

/// What the background Liatir says to a command. `wait` and `retry` must keep their meaning in
/// every version: they are all a background Liatir of another version ever says to a command.
#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum Reply {
    /// The command is taken; it starts when the frontend lets it. `pid` is the background Liatir's.
    Accepted { pid: i32 },
    /// This background Liatir runs commands from another environment or version. The command
    /// waits until they finish and this one ends.
    Wait,
    /// It ended: start a new background Liatir.
    Retry,
    Print { text: String, error: bool },
    Exit { status: i32 },
}

/// The one line a starting background Liatir writes on its standard output, which the command that
/// started it reads.
#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "kebab-case")]
pub enum Started {
    /// It listens on the socket.
    Ready,
    /// Another Liatir holds the instance lock: the app, or a background Liatir starting or ending.
    Busy,
    /// It cannot run here; the message is for the terminal.
    Failed { status: i32, error: String },
}

/// Writes the one line a starting background Liatir reports, on the standard output
/// `reserve_stdout` kept: the pipe the command that started it reads.
pub fn report(started: &Started) {
    let line = serde_json::to_string(started).expect("a report serializes");
    crate::bridge::headless::print(&format!("{line}\n"), false);
}

/// `LiatirHeadlessHostBatch` in `@liatir/core`.
#[derive(Debug, Serialize)]
pub struct HostBatch {
    commands: Vec<HostCommand>,
    abandoned: Vec<u64>,
    deferred: Vec<DeferredCommand>,
}

#[derive(Debug, Clone, Serialize)]
struct HostCommand {
    id: u64,
    command: Value,
}

/// A command waiting for this background Liatir to end, as `liatir status` reports it.
#[derive(Debug, Clone, Serialize)]
struct DeferredCommand {
    command: Value,
    /// When it arrived, in milliseconds since 1970.
    since: u64,
}

type Output = mpsc::UnboundedSender<Reply>;

#[derive(Default)]
struct HostState {
    next_id: u64,
    /// Taken commands the frontend has not taken yet.
    waiting: Vec<HostCommand>,
    /// Commands whose terminal went away, which the frontend has not been told about yet.
    abandoned: Vec<u64>,
    /// Every taken command until it finishes: where its output goes.
    outputs: HashMap<u64, Output>,
    /// Commands waiting for this background Liatir to end, to start one of their own.
    deferred: Vec<(DeferredCommand, Output)>,
    /// Set when a command from another environment arrives. Every later command then waits too, so
    /// the running ones drain and that command is not starved.
    draining: bool,
    ending: bool,
}

/// What became of a command that connected.
enum Admission {
    Taken(u64),
    Deferred,
    /// This background Liatir is ending; the command closes and tries again.
    Closed,
}

pub struct CommandHost {
    app: AppHandle,
    fingerprint: String,
    socket: PathBuf,
    state: Mutex<HostState>,
    /// Each connection holds a clone. Ending drops this one and waits for the rest, so every
    /// command's last line leaves before the process does.
    connections: Mutex<Option<mpsc::Sender<()>>>,
    all_closed: Mutex<Option<mpsc::Receiver<()>>>,
}

impl CommandHost {
    fn lock(&self) -> MutexGuard<'_, HostState> {
        self.state.lock().unwrap_or_else(PoisonError::into_inner)
    }

    fn notify(&self) {
        let _ = self.app.emit_to("main", CHANGED_EVENT, ());
    }

    fn admit(self: &Arc<Self>, request: Request, output: Output) -> Admission {
        let mut state = self.lock();
        if state.ending {
            return Admission::Closed;
        }
        if !request.any_environment && (state.draining || request.fingerprint != self.fingerprint) {
            state.draining = true;
            let _ = output.send(Reply::Wait);
            state.deferred.push((DeferredCommand { command: request.command, since: crate::bridge::jobs::now_ms() }, output));
            let ending = Self::end_when_idle(&mut state);
            drop(state);
            if ending {
                self.end();
            }
            return Admission::Deferred;
        }
        state.next_id += 1;
        let id = state.next_id;
        let _ = output.send(Reply::Accepted { pid: std::process::id() as i32 });
        state.outputs.insert(id, output);
        state.waiting.push(HostCommand { id, command: request.command });
        drop(state);
        self.notify();
        Admission::Taken(id)
    }

    /// A command's terminal went away, as with Ctrl+C: its run stops.
    fn abandon(self: &Arc<Self>, id: u64) {
        let mut state = self.lock();
        if !state.outputs.contains_key(&id) {
            return;
        }
        if let Some(index) = state.waiting.iter().position(|command| command.id == id) {
            // The frontend never saw it, so there is nothing to stop.
            state.waiting.remove(index);
            state.outputs.remove(&id);
            let ending = Self::end_when_idle(&mut state);
            drop(state);
            if ending {
                self.end();
            }
            return;
        }
        state.abandoned.push(id);
        drop(state);
        self.notify();
    }

    pub fn take(&self) -> HostBatch {
        let mut state = self.lock();
        // A command whose terminal went away no longer listens.
        state.deferred.retain(|(_, output)| !output.is_closed());
        HostBatch {
            commands: std::mem::take(&mut state.waiting),
            abandoned: std::mem::take(&mut state.abandoned),
            deferred: state.deferred.iter().map(|(command, _)| command.clone()).collect(),
        }
    }

    pub fn print(&self, id: u64, text: String, error: bool) {
        // A command whose terminal went away has nobody to print to.
        if let Some(output) = self.lock().outputs.get(&id) {
            let _ = output.send(Reply::Print { text, error });
        }
    }

    pub fn finish(self: &Arc<Self>, id: u64, status: i32) {
        let mut state = self.lock();
        if let Some(output) = state.outputs.remove(&id) {
            let _ = output.send(Reply::Exit { status });
        }
        state.abandoned.retain(|abandoned| *abandoned != id);
        let ending = Self::end_when_idle(&mut state);
        drop(state);
        if ending {
            self.end();
        }
    }

    /// Decides, under the lock that admits commands, that this background Liatir ends, when no
    /// command is left. Commands that waited for it are told to start their own.
    fn end_when_idle(state: &mut HostState) -> bool {
        if state.ending || !state.outputs.is_empty() || !state.waiting.is_empty() {
            return false;
        }
        state.ending = true;
        for (_, output) in state.deferred.drain(..) {
            let _ = output.send(Reply::Retry);
        }
        true
    }

    fn end_if_idle(self: &Arc<Self>) {
        let ending = Self::end_when_idle(&mut self.lock());
        if ending {
            self.end();
        }
    }

    fn end(self: &Arc<Self>) {
        let host = self.clone();
        tauri::async_runtime::spawn(async move {
            // A command arriving now starts a new background Liatir, which takes the lock once this
            // process has exited.
            let _ = std::fs::remove_file(&host.socket);
            host.connections.lock().unwrap_or_else(PoisonError::into_inner).take();
            let closed = host.all_closed.lock().unwrap_or_else(PoisonError::into_inner).take();
            if let Some(mut closed) = closed {
                let drained = async { while closed.recv().await.is_some() {} };
                let _ = tokio::time::timeout(std::time::Duration::from_secs(5), drained).await;
            }
            host.app.cleanup_before_exit();
            std::process::exit(0);
        });
    }
}

#[cfg(target_os = "linux")]
mod serve {
    use super::*;
    use std::os::unix::fs::PermissionsExt;
    use std::time::Duration;
    use tokio::io::{AsyncBufReadExt, AsyncWriteExt, BufReader};
    use tokio::net::UnixStream;

    /// A background Liatir whose command never arrives, such as when the terminal that started it
    /// closed meanwhile, ends after this.
    const FIRST_COMMAND_WAIT: Duration = Duration::from_secs(60);

    /// Listens on `socket` and serves the commands that connect. Called from setup, once this
    /// process holds the instance lock.
    pub fn serve(app: &AppHandle, fingerprint: String, socket: PathBuf) -> std::io::Result<Arc<CommandHost>> {
        if let Some(dir) = socket.parent() {
            std::fs::create_dir_all(dir)?;
        }
        // This process holds the instance lock, so a socket left here belongs to a Liatir that ended.
        let _ = std::fs::remove_file(&socket);
        let listener = std::os::unix::net::UnixListener::bind(&socket)?;
        std::fs::set_permissions(&socket, std::fs::Permissions::from_mode(0o600))?;
        listener.set_nonblocking(true)?;

        let (alive, all_closed) = mpsc::channel::<()>(1);
        let host = Arc::new(CommandHost {
            app: app.clone(),
            fingerprint,
            socket,
            state: Mutex::default(),
            connections: Mutex::new(Some(alive)),
            all_closed: Mutex::new(Some(all_closed)),
        });

        let accepting = host.clone();
        tauri::async_runtime::spawn(async move {
            let listener = match tokio::net::UnixListener::from_std(listener) {
                Ok(listener) => listener,
                Err(error) => {
                    eprintln!("[command-host] cannot listen: {error}");
                    return;
                }
            };
            loop {
                let stream = match listener.accept().await {
                    Ok((stream, _)) => stream,
                    Err(error) => {
                        eprintln!("[command-host] cannot accept a command: {error}");
                        tokio::time::sleep(Duration::from_millis(100)).await;
                        continue;
                    }
                };
                let alive = accepting.connections.lock().unwrap_or_else(PoisonError::into_inner).clone();
                // None once ending: dropping the stream tells the command to try again.
                if let Some(alive) = alive {
                    tauri::async_runtime::spawn(converse(accepting.clone(), stream, alive));
                }
            }
        });

        let idle = host.clone();
        tauri::async_runtime::spawn(async move {
            tokio::time::sleep(FIRST_COMMAND_WAIT).await;
            idle.end_if_idle();
        });
        Ok(host)
    }

    async fn converse(host: Arc<CommandHost>, stream: UnixStream, _alive: mpsc::Sender<()>) {
        // The socket is the user's own file already; this also refuses anyone who reached it anyway.
        // SAFETY: getuid cannot fail.
        let own_uid = unsafe { libc::getuid() };
        if !stream.peer_cred().is_ok_and(|cred| cred.uid() == own_uid) {
            return;
        }
        let (read, mut write) = stream.into_split();
        let mut lines = BufReader::new(read).lines();
        let Ok(Some(line)) = lines.next_line().await else { return };
        let Ok(request) = serde_json::from_str::<Request>(&line) else { return };
        let (output, mut replies) = mpsc::unbounded_channel();
        let admission = host.admit(request, output);
        if matches!(admission, Admission::Closed) {
            return;
        }
        let mut gone = false;
        loop {
            tokio::select! {
                reply = replies.recv() => {
                    let Some(reply) = reply else { break };
                    let last = matches!(reply, Reply::Exit { .. } | Reply::Retry);
                    let mut text = serde_json::to_string(&reply).expect("a reply serializes");
                    text.push('\n');
                    if write.write_all(text.as_bytes()).await.is_err() {
                        gone = true;
                        break;
                    }
                    if last {
                        break;
                    }
                }
                // A command sends nothing after its request; the end of its input means it is gone.
                line = lines.next_line() => {
                    if !matches!(line, Ok(Some(_))) {
                        gone = true;
                        break;
                    }
                }
            }
        }
        if let (true, Admission::Taken(id)) = (gone, admission) {
            host.abandon(id);
        }
    }
}

#[cfg(target_os = "linux")]
pub use serve::serve;

/// Points this process's standard output and error at the background Liatir's log, so what it and
/// the tools it runs write is kept. The log starts empty with each background Liatir.
#[cfg(target_os = "linux")]
pub fn write_output_to(log: &Path) -> std::io::Result<()> {
    use std::os::fd::AsRawFd;
    let file = std::fs::File::create(log)?;
    for target in [libc::STDOUT_FILENO, libc::STDERR_FILENO] {
        // SAFETY: both descriptors are this process's own, and `file` is open.
        if unsafe { libc::dup2(file.as_raw_fd(), target) } < 0 {
            return Err(std::io::Error::last_os_error());
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn variables(pairs: &[(&str, &str)]) -> impl Iterator<Item = (String, String)> {
        pairs.iter().map(|(name, value)| (name.to_string(), value.to_string())).collect::<Vec<_>>().into_iter()
    }

    #[test]
    fn two_terminals_of_one_person_share_a_fingerprint() {
        let program = Some(Path::new("/usr/bin/liatir"));
        let first = fingerprint_of(variables(&[("PATH", "/usr/bin"), ("PWD", "/data"), ("SSH_TTY", "/dev/pts/1")]), program);
        let second = fingerprint_of(variables(&[("SSH_TTY", "/dev/pts/4"), ("PATH", "/usr/bin"), ("PWD", "/home")]), program);
        assert_eq!(first, second);
    }

    #[test]
    fn two_launches_of_one_appimage_share_a_fingerprint() {
        let program = Some(Path::new("/home/me/Liatir.AppImage"));
        let launch = |mount: &str, typed_in: &str| {
            fingerprint_of(
                variables(&[
                    ("APPIMAGE", "/home/me/Liatir.AppImage"),
                    ("APPDIR", mount),
                    ("XDG_DATA_DIRS", &format!("{mount}/usr/share:/usr/share")),
                    ("OWD", typed_in),
                    ("ARGV0", "./Liatir.AppImage"),
                ]),
                program,
            )
        };
        assert_eq!(launch("/tmp/.mount_LiatiraB1", "/data"), launch("/tmp/.mount_LiatirzZ9", "/home/me"));
    }

    #[test]
    fn another_path_or_program_is_another_environment() {
        let program = Some(Path::new("/usr/bin/liatir"));
        let base = fingerprint_of(variables(&[("PATH", "/usr/bin")]), program);
        assert_ne!(base, fingerprint_of(variables(&[("PATH", "/opt/conda/bin:/usr/bin")]), program));
        assert_ne!(base, fingerprint_of(variables(&[("PATH", "/usr/bin"), ("CUDA_VISIBLE_DEVICES", "1")]), program));
        assert_ne!(base, fingerprint_of(variables(&[("PATH", "/usr/bin")]), Some(Path::new("/opt/liatir/liatir"))));
    }

    #[test]
    fn only_a_request_that_says_so_comes_from_any_environment() {
        let read = |json: &str| serde_json::from_str::<Request>(json).unwrap().any_environment;
        assert!(!read(r#"{"fingerprint":"a","command":{}}"#));
        assert!(read(r#"{"fingerprint":"a","any_environment":true,"command":{}}"#));
    }

    #[test]
    fn replies_are_one_json_line_each() {
        assert_eq!(serde_json::to_string(&Reply::Wait).unwrap(), r#"{"type":"wait"}"#);
        assert_eq!(
            serde_json::to_string(&Reply::Print { text: "x\n".into(), error: false }).unwrap(),
            r#"{"type":"print","text":"x\n","error":false}"#,
        );
        assert_eq!(serde_json::from_str::<Started>(r#"{"type":"busy"}"#).unwrap(), Started::Busy);
    }
}
