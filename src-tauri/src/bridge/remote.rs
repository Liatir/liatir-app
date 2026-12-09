//! The app's half of a pipeline run on a server (`.context/decisions/remote-runs.md`).
//!
//! The app reaches the server with the computer's own `ssh`, and runs `liatir --remote` commands
//! there (`helpers::remote_server` is their half), one connection each. The commands below make one
//! such connection; which, and when, is the frontend's decision (`frontend/src/lib/remote/`), which
//! owns the run.
//!
//! Liatir signs in with a key of its own, made once and kept in its data folder, or with the keys
//! the person already has. A server that knows neither is asked for with the password, once, to add
//! Liatir's key to it; the password is never kept.

use super::headless::REMOTE_FLAG;
use super::jobs::{JobRegistry, JobStatus};
use super::plugin_progress::lia_plugin_progress;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{self, BufRead, BufReader, Read, Write};
use std::path::{Component, Path, PathBuf};
use std::process::{Child, Command, ExitStatus, Stdio};
use std::sync::{Mutex, PoisonError};
use std::thread::JoinHandle;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

/// What the two halves must agree on: `LIATIR_REMOTE_PROTOCOL` in `@liatir/core`; a test keeps the
/// two equal. It changes when one half can no longer understand the other.
pub const PROTOCOL: u32 = 1;

const NOT_INSTALLED: &str = "Liatir is not installed on the server.";
const UPDATE_SERVER: &str = "Liatir on the server is too old for this. Update it there, then try again.";
const UPDATE_APP: &str = "Liatir on this computer is too old for the server's. Update it, then try again.";

/// Hands the password of the server being added to this program when `ssh` starts it to ask.
const ASKPASS_PASSWORD: &str = "LIATIR_ASKPASS_PASSWORD";

/// Adds the key on standard input to the ones that may sign in to the server, as `ssh-copy-id` does.
const ADD_KEY: &str = "exec sh -c 'umask 077; mkdir -p .ssh && cat >> .ssh/authorized_keys && \
    { ! command -v restorecon >/dev/null || restorecon -F .ssh .ssh/authorized_keys; }'";

/// How long to wait before trying again a connection that was lost.
const RETRY_WAIT: Duration = Duration::from_secs(10);

/// The part of `LiatirServer` in `@liatir/core` a connection needs.
#[derive(Debug, Clone, Deserialize)]
pub struct RemoteServer {
    host: String,
    user: String,
    port: Option<u16>,
}

/// `LiatirRemoteError` in `@liatir/core`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct RemoteError {
    kind: RemoteErrorKind,
    message: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
enum RemoteErrorKind {
    /// The server lets in none of the keys, or not with this password.
    Password,
    /// The server could not be reached, or the connection was lost: the same may work later.
    Connection,
    /// Anything else: the same would fail again.
    Failed,
}

fn failed(message: impl ToString) -> RemoteError {
    RemoteError { kind: RemoteErrorKind::Failed, message: message.to_string() }
}

/// `LiatirRemoteFile` in `@liatir/core`.
#[derive(Debug, PartialEq, Serialize)]
pub struct RemoteFile {
    name: String,
    size: u64,
    sha256: String,
}

/// When `ssh` started this program to ask for a password (`SSH_ASKPASS`), prints it and exits.
pub fn answer_askpass() {
    if let Some(password) = std::env::var_os(ASKPASS_PASSWORD) {
        println!("{}", password.to_string_lossy());
        std::process::exit(0);
    }
}

/// Checks that the server lets Liatir in and has a Liatir this one can work with. With a password,
/// first makes the server let Liatir in from now on.
#[tauri::command]
pub async fn lia_remote_connect(app: AppHandle, server: RemoteServer, password: Option<String>) -> Result<(), RemoteError> {
    blocking(move || {
        if let Some(password) = password {
            add_key(&app, &server, &password)?;
        }
        let reply = run(on_server(&app, &server, &["hello"])?, b"").map_err(|error| match error.kind {
            // `hello` fails only where Liatir does not know it.
            RemoteErrorKind::Failed if error.message != NOT_INSTALLED => failed(UPDATE_SERVER),
            _ => error,
        })?;
        let protocol = last_json(&reply).and_then(|hello| hello.get("protocol")?.as_u64());
        match protocol {
            Some(protocol) if protocol == u64::from(PROTOCOL) => Ok(()),
            Some(protocol) if protocol > u64::from(PROTOCOL) => Err(failed(UPDATE_APP)),
            _ => Err(failed(UPDATE_SERVER)),
        }
    })
    .await
}

/// Runs one `liatir --remote` command on the server, with `input` on its standard input, and returns
/// what it answered.
#[tauri::command]
pub async fn lia_remote_call(
    app: AppHandle,
    server: RemoteServer,
    words: Vec<String>,
    input: Option<String>,
) -> Result<Option<Value>, RemoteError> {
    blocking(move || {
        let words: Vec<&str> = words.iter().map(String::as_str).collect();
        let reply = run(on_server(&app, &server, &words)?, input.unwrap_or_default().as_bytes())?;
        Ok(last_json(&reply))
    })
    .await
}

/// Describes a file of this computer to the server, which keeps it under its contents' SHA-256.
#[tauri::command]
pub async fn lia_remote_file(path: String) -> Result<RemoteFile, RemoteError> {
    blocking(move || describe(Path::new(&path))).await
}

fn describe(path: &Path) -> Result<RemoteFile, RemoteError> {
    let unreadable = |e: io::Error| failed(format!("Cannot read {}: {e}", path.display()));
    let name = path.file_name().ok_or_else(|| failed(format!("{} is not a file.", path.display())))?;
    let mut hasher = Sha256::new();
    let size = io::copy(&mut File::open(path).map_err(unreadable)?, &mut hasher).map_err(unreadable)?;
    Ok(RemoteFile { name: name.to_string_lossy().into_owned(), size, sha256: format!("{:x}", hasher.finalize()) })
}

/// Sends the file `path` to the server as file number `index` of the run, showing on the Job
/// `job_id` how far it is.
#[tauri::command]
pub async fn lia_remote_put(
    app: AppHandle,
    server: RemoteServer,
    run_id: String,
    index: usize,
    path: String,
    job_id: String,
) -> Result<(), RemoteError> {
    blocking(move || {
        let mut file = File::open(&path).map_err(|e| failed(format!("Cannot read {path}: {e}")))?;
        let total = file.metadata().map(|file| file.len()).unwrap_or(0);
        let mut transfer = Transfer::new(&app, &job_id, total);
        let command = on_server(&app, &server, &["put", &run_id, &index.to_string()])?;
        let mut ssh = Ssh::start(command, Stdio::piped(), Stdio::null())?;
        let sent = send(&mut file, ssh.child.stdin.take(), &mut transfer);
        ssh.finish(sent)
    })
    .await
}

/// Copies `file` to `output` until the server has enough of it: it ends at once when it already has
/// the file, and its exit status then says that all is well.
fn send(file: &mut impl Read, output: Option<impl Write>, transfer: &mut Transfer) -> Result<(), RemoteError> {
    let Some(mut output) = output else { return Ok(()) };
    let mut buffer = vec![0; 1 << 18];
    loop {
        let read = file.read(&mut buffer).map_err(|e| failed(format!("Cannot read the file to send: {e}")))?;
        if read == 0 || output.write_all(&buffer[..read]).is_err() {
            return Ok(());
        }
        transfer.advance(read as u64)?;
    }
}

/// Brings the folders of a run that ended on the server to `dest`, a folder in Liatir's own data,
/// showing on the Job `job_id` how far it is. A lost connection is tried again, from the file it was
/// at, until the Job is stopped.
#[tauri::command]
pub async fn lia_remote_fetch(
    app: AppHandle,
    server: RemoteServer,
    run_id: String,
    dest: String,
    job_id: String,
) -> Result<(), RemoteError> {
    blocking(move || {
        let dest = super::fs::lia_fs_safe_join_data(&app, &dest).map_err(failed)?;
        let mut received = 0;
        loop {
            match fetch(&app, &server, &run_id, &dest, &job_id, &mut received) {
                Err(error) if error.kind == RemoteErrorKind::Connection => wait_to_retry(&app, &job_id)?,
                done => return done,
            }
        }
    })
    .await
}

fn fetch(
    app: &AppHandle,
    server: &RemoteServer,
    run_id: &str,
    dest: &Path,
    job_id: &str,
    received: &mut usize,
) -> Result<(), RemoteError> {
    let command = on_server(app, server, &["fetch", run_id, &received.to_string()])?;
    let mut ssh = Ssh::start(command, Stdio::null(), Stdio::piped())?;
    let Some(output) = ssh.child.stdout.take() else { return Err(failed("Cannot read from the server.")) };
    let mut transfer = Transfer::new(app, job_id, 0);
    let unpacked = unpack(&mut BufReader::with_capacity(1 << 18, output), dest, received, &mut transfer);
    let whole = unpacked.as_ref().is_ok_and(|whole| *whole);
    ssh.finish(unpacked.map(|_| ()))?;
    if whole {
        Ok(())
    } else {
        Err(RemoteError { kind: RemoteErrorKind::Connection, message: "The connection to the server was lost.".into() })
    }
}

/// One line of what the server sends (`fetch` in `helpers::remote_server`).
#[derive(Deserialize)]
#[serde(untagged)]
enum Sent {
    Total { total: u64 },
    File { path: String, size: u64 },
    End { end: bool },
}

/// Writes the files the server sends into `dest`, counting the whole ones in `received`. Returns
/// whether it got to the last.
fn unpack(
    input: &mut impl BufRead,
    dest: &Path,
    received: &mut usize,
    transfer: &mut Transfer,
) -> Result<bool, RemoteError> {
    let mut begun = false;
    let mut line = Vec::new();
    loop {
        line.clear();
        if !matches!(input.read_until(b'\n', &mut line), Ok(read) if read > 0) {
            return Ok(false);
        }
        match serde_json::from_slice(&line) {
            Ok(Sent::Total { total }) if !begun => {
                begun = true;
                transfer.total = total;
            }
            Ok(Sent::File { path, size }) if begun => {
                let path = inside(dest, &path)?;
                if !receive(input, &path, size, transfer)? {
                    return Ok(false);
                }
                *received += 1;
            }
            Ok(Sent::End { end: true }) if begun => return Ok(true),
            // Cut off in the middle of a line.
            _ if line.last() != Some(&b'\n') => return Ok(false),
            // What the server's own startup files print comes first.
            _ if !begun => {}
            _ => return Err(failed("The server sent something Liatir cannot read.")),
        }
    }
}

/// `path` in `dest`, when it names a file in it and nothing else.
fn inside(dest: &Path, path: &str) -> Result<PathBuf, RemoteError> {
    let relative = Path::new(path);
    if path.is_empty() || !relative.components().all(|part| matches!(part, Component::Normal(_))) {
        return Err(failed(format!("The server sent a file Liatir cannot keep: {path}")));
    }
    Ok(dest.join(relative))
}

/// Writes the next `size` bytes to `path`; `false` when there are not as many.
fn receive(input: &mut impl Read, path: &Path, size: u64, transfer: &mut Transfer) -> Result<bool, RemoteError> {
    let unwritable = |e: io::Error| failed(format!("Cannot save {}: {e}", path.display()));
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(unwritable)?;
    }
    let mut file = File::create(path).map_err(unwritable)?;
    let mut buffer = vec![0; 1 << 18];
    let mut left = size;
    while left > 0 {
        let wanted = buffer.len().min(usize::try_from(left).unwrap_or(usize::MAX));
        let read = match input.read(&mut buffer[..wanted]) {
            Ok(0) | Err(_) => return Ok(false),
            Ok(read) => read,
        };
        file.write_all(&buffer[..read]).map_err(unwritable)?;
        left -= read as u64;
        transfer.advance(read as u64)?;
    }
    Ok(true)
}

/// Files on their way, whose progress shows on a Job. Stopping the Job stops them.
struct Transfer<'a> {
    job: Option<(&'a AppHandle, &'a str)>,
    total: u64,
    done: u64,
    shown: Instant,
}

impl<'a> Transfer<'a> {
    fn new(app: &'a AppHandle, job_id: &'a str, total: u64) -> Self {
        Self { job: Some((app, job_id)), total, done: 0, shown: Instant::now() }
    }

    fn advance(&mut self, bytes: u64) -> Result<(), RemoteError> {
        self.done += bytes;
        let Some((app, job_id)) = self.job else { return Ok(()) };
        if self.shown.elapsed() < Duration::from_millis(500) {
            return Ok(());
        }
        self.shown = Instant::now();
        require_running(app, job_id)?;
        let percent = (100 * self.done).checked_div(self.total).unwrap_or(0).min(100);
        lia_plugin_progress(app.clone(), job_id.into(), Some(percent), Some(100), Some("Copying".into()), None, None)
            .map_err(failed)
    }
}

fn require_running(app: &AppHandle, job_id: &str) -> Result<(), RemoteError> {
    let registry = app.state::<JobRegistry>();
    let jobs = registry.jobs.lock().unwrap_or_else(PoisonError::into_inner);
    match jobs.get(job_id) {
        Some(job) if job.entry.status == JobStatus::Running => Ok(()),
        _ => Err(failed("Stopped.")),
    }
}

fn wait_to_retry(app: &AppHandle, job_id: &str) -> Result<(), RemoteError> {
    let until = Instant::now() + RETRY_WAIT;
    while Instant::now() < until {
        require_running(app, job_id)?;
        std::thread::sleep(Duration::from_millis(500));
    }
    Ok(())
}

/// A connection files go through.
struct Ssh {
    child: Child,
    errors: JoinHandle<String>,
}

impl Ssh {
    fn start(mut command: Command, input: Stdio, output: Stdio) -> Result<Self, RemoteError> {
        let mut child = command.stdin(input).stdout(output).stderr(Stdio::piped()).spawn().map_err(no_ssh)?;
        let stderr = child.stderr.take();
        let errors = std::thread::spawn(move || {
            let mut text = Vec::new();
            if let Some(mut stderr) = stderr {
                let _ = stderr.read_to_end(&mut text);
            }
            String::from_utf8_lossy(&text).into_owned()
        });
        Ok(Self { child, errors })
    }

    /// Ends the connection. What went wrong on this computer comes before what the server says.
    fn finish(mut self, transferred: Result<(), RemoteError>) -> Result<(), RemoteError> {
        if transferred.is_err() {
            let _ = self.child.kill();
        }
        let status = self.child.wait().map_err(failed)?;
        let errors = self.errors.join().unwrap_or_default();
        transferred?;
        outcome(status, &errors)
    }
}

async fn blocking<T: Send + 'static>(
    work: impl FnOnce() -> Result<T, RemoteError> + Send + 'static,
) -> Result<T, RemoteError> {
    tauri::async_runtime::spawn_blocking(work).await.unwrap_or_else(|e| Err(failed(e)))
}

/// Runs `command` to its end, with `input` on its standard input, and returns what it printed.
fn run(mut command: Command, input: &[u8]) -> Result<String, RemoteError> {
    let mut child =
        command.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().map_err(no_ssh)?;
    let stdin = child.stdin.take();
    let output = std::thread::scope(|scope| {
        // Dropped once written, which tells the server that this was all.
        scope.spawn(move || stdin.map(|mut stdin| stdin.write_all(input)));
        child.wait_with_output()
    })
    .map_err(failed)?;
    outcome(output.status, &String::from_utf8_lossy(&output.stderr))?;
    Ok(String::from_utf8_lossy(&output.stdout).into_owned())
}

/// The answer of a `liatir --remote` command: its last line, as the server's own startup files may
/// print before it.
fn last_json(reply: &str) -> Option<Value> {
    reply.lines().rev().find_map(|line| serde_json::from_str(line).ok().filter(Value::is_object))
}

/// What the end of an `ssh` means. It ends with 255 when the connection failed, or on Windows -1 when
/// it was lost, and otherwise as the command it ran on the server did.
fn outcome(status: ExitStatus, errors: &str) -> Result<(), RemoteError> {
    understand(status.code(), errors)
}

fn understand(code: Option<i32>, errors: &str) -> Result<(), RemoteError> {
    let last = errors.lines().rev().map(str::trim).find(|line| !line.is_empty()).unwrap_or("");
    let error = |kind, message: &str| Err(RemoteError { kind, message: message.to_string() });
    match code {
        Some(0) => Ok(()),
        Some(255) if errors.contains("Permission denied") => {
            error(RemoteErrorKind::Password, "The server did not let Liatir in.")
        }
        Some(255) if errors.contains("Host key verification failed") => error(
            RemoteErrorKind::Failed,
            "The server at this address is not the one Liatir knew. If that is expected, such as after \
             reinstalling it, forget the old one with the command `ssh-keygen -R <address>`.",
        ),
        Some(255 | -1) | None => error(
            RemoteErrorKind::Connection,
            if last.is_empty() { "The connection to the server was lost." } else { last },
        ),
        Some(127) => error(RemoteErrorKind::Failed, NOT_INSTALLED),
        Some(_) => {
            let message = last.trim_start_matches("liatir: ");
            error(RemoteErrorKind::Failed, if message.is_empty() { "Liatir on the server failed." } else { message })
        }
    }
}

fn no_ssh(error: io::Error) -> RemoteError {
    if error.kind() != io::ErrorKind::NotFound {
        return failed(format!("Cannot start ssh: {error}"));
    }
    failed(if cfg!(windows) {
        "Windows has no SSH program. Add \"OpenSSH Client\" in Windows Settings, System, Optional features."
    } else {
        "This computer has no SSH program. Install OpenSSH, then try again."
    })
}

impl RemoteServer {
    /// `user@host`, when `ssh` can read it as nothing else.
    fn destination(&self) -> Result<String, RemoteError> {
        let plain = |text: &str, allowed: &str| {
            !text.is_empty()
                && !text.starts_with('-')
                && text.chars().all(|c| c.is_alphanumeric() || allowed.contains(c))
        };
        if !plain(&self.host, "._-:") {
            return Err(failed("The server's address is not valid."));
        }
        if !plain(&self.user, "._-+@\\") {
            return Err(failed("The user name is not valid."));
        }
        Ok(format!("{}@{}", self.user, self.host))
    }
}

/// A program of OpenSSH: on Windows the one that comes with it, whatever else is on the PATH.
#[cfg(windows)]
fn openssh(program: &str) -> Command {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    let own = std::env::var_os("SystemRoot")
        .map(|root| PathBuf::from(root).join("System32").join("OpenSSH").join(format!("{program}.exe")))
        .filter(|path| path.is_file());
    let mut command = Command::new(own.unwrap_or_else(|| program.into()));
    command.creation_flags(CREATE_NO_WINDOW);
    command
}

#[cfg(not(windows))]
fn openssh(program: &str) -> Command {
    Command::new(program)
}

/// `ssh` to the server, for the caller to add how to sign in, the destination and what to run.
fn ssh(server: &RemoteServer) -> Command {
    let mut command = openssh("ssh");
    command.arg("-T");
    for option in ["StrictHostKeyChecking=accept-new", "ConnectTimeout=15", "ServerAliveInterval=15", "LogLevel=ERROR"] {
        command.args(["-o", option]);
    }
    if let Some(port) = server.port {
        command.args(["-p", &port.to_string()]);
    }
    command
}

/// The `liatir --remote` command made of `words`, on the server.
fn on_server(app: &AppHandle, server: &RemoteServer, words: &[&str]) -> Result<Command, RemoteError> {
    // The server's shell reads them, so nothing it could take for anything but a word.
    if !words.iter().all(|word| word.bytes().all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')) {
        return Err(failed("Not a command for a server."));
    }
    let mut command = ssh(server);
    command.args(["-o", "BatchMode=yes"]);
    command.arg("-i").arg(own_key(app)?);
    // Naming a key makes `ssh` leave out the ones it would try by itself.
    if let Ok(home) = app.path().home_dir() {
        for name in ["id_ed25519", "id_ecdsa", "id_rsa"] {
            let key = home.join(".ssh").join(name);
            if key.is_file() {
                command.arg("-i").arg(key);
            }
        }
    }
    command.arg(server.destination()?).arg("liatir").arg(REMOTE_FLAG).args(words);
    Ok(command)
}

/// The key Liatir signs in to servers with, made the first time.
fn own_key(app: &AppHandle) -> Result<PathBuf, RemoteError> {
    static MAKING: Mutex<()> = Mutex::new(());
    let _making = MAKING.lock().unwrap_or_else(PoisonError::into_inner);
    let dir = app.path().app_data_dir().map_err(failed)?.join("ssh");
    let key = dir.join("id_ed25519");
    if !key.is_file() {
        fs::create_dir_all(&dir).map_err(failed)?;
        let mut keygen = openssh("ssh-keygen");
        keygen.args(["-q", "-t", "ed25519", "-N", "", "-C", "Liatir", "-f"]).arg(&key);
        run(keygen, b"")?;
    }
    Ok(key)
}

/// Makes the server let Liatir's key in, signing in with the password.
fn add_key(app: &AppHandle, server: &RemoteServer, password: &str) -> Result<(), RemoteError> {
    let public = fs::read_to_string(own_key(app)?.with_extension("pub")).map_err(failed)?;
    let mut command = ssh(server);
    for option in
        ["PubkeyAuthentication=no", "PreferredAuthentications=keyboard-interactive,password", "NumberOfPasswordPrompts=1"]
    {
        command.args(["-o", option]);
    }
    command.arg(server.destination()?).arg(ADD_KEY);
    command
        .env("SSH_ASKPASS", std::env::current_exe().map_err(failed)?)
        .env("SSH_ASKPASS_REQUIRE", "force")
        .env(ASKPASS_PASSWORD, password);
    // An older `ssh` asks this way only where there is a display.
    if std::env::var_os("DISPLAY").is_none() {
        command.env("DISPLAY", ":0");
    }
    // On a line of its own, even where the last key there lacks its line end.
    run(command, format!("\n{}\n", public.trim()).as_bytes()).map(|_| ())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn server(user: &str, host: &str) -> RemoteServer {
        RemoteServer { host: host.into(), user: user.into(), port: None }
    }

    fn unwatched<'a>() -> Transfer<'a> {
        Transfer { job: None, total: 0, done: 0, shown: Instant::now() }
    }

    struct Scratch(PathBuf);

    impl Scratch {
        fn new() -> Self {
            let dir = std::env::temp_dir().join(format!("liatir-remote-{}", uuid::Uuid::new_v4()));
            fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }
    }

    impl Drop for Scratch {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    #[test]
    fn the_protocol_is_the_shared_contract_s() {
        let contract = fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../packages/liatir-core/src/remote.ts"))
            .expect("packages/liatir-core/src/remote.ts");
        assert!(contract.contains(&format!("export const LIATIR_REMOTE_PROTOCOL = {PROTOCOL};")));
    }

    #[test]
    fn ssh_reads_the_destination_as_nothing_else() {
        assert_eq!(server("ada", "lab.example.org").destination().unwrap(), "ada@lab.example.org");
        for host in ["", "-oProxyCommand=x", "lab example", "lab;reboot", "$(reboot)"] {
            assert!(server("ada", host).destination().is_err(), "{host}");
        }
        for user in ["", "-l", "ada lovelace", "ada;reboot"] {
            assert!(server(user, "lab").destination().is_err(), "{user}");
        }
    }

    #[test]
    fn understands_how_ssh_ended() {
        let kind = |code, errors: &str| understand(code, errors).unwrap_err().kind;
        assert_eq!(understand(Some(0), "noise"), Ok(()));
        assert_eq!(kind(Some(255), "ada@lab: Permission denied (publickey,password).\r\n"), RemoteErrorKind::Password);
        assert_eq!(kind(Some(255), "Host key verification failed.\n"), RemoteErrorKind::Failed);
        assert_eq!(kind(Some(255), "ssh: connect to host lab port 22: Connection timed out"), RemoteErrorKind::Connection);
        assert_eq!(kind(Some(-1), "Connection to lab closed by remote host.\r\n"), RemoteErrorKind::Connection);
        assert_eq!(kind(None, ""), RemoteErrorKind::Connection);
        assert_eq!(understand(Some(127), "sh: 1: liatir: not found").unwrap_err().message, NOT_INSTALLED);
        assert_eq!(understand(Some(2), "noise\nliatir: no such Plugin\n").unwrap_err(), failed("no such Plugin"));
    }

    #[test]
    fn finds_the_answer_among_what_the_server_prints() {
        assert_eq!(last_json("Welcome!\n5\n{\"state\":\"unknown\"}\n"), Some(serde_json::json!({ "state": "unknown" })));
        assert_eq!(last_json("Welcome!\n"), None);
    }

    #[test]
    fn describes_a_file() {
        let scratch = Scratch::new();
        fs::write(scratch.0.join("a b.txt"), "abc").unwrap();
        let file = describe(&scratch.0.join("a b.txt")).unwrap();
        assert_eq!((file.name.as_str(), file.size), ("a b.txt", 3));
        assert_eq!(file.sha256, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
        assert!(describe(&scratch.0.join("missing")).is_err());
    }

    #[test]
    fn unpacks_what_the_server_sends_however_far_it_gets() {
        let scratch = Scratch::new();
        let sent = "Welcome!\n{\"total\":7}\n{\"path\":\"run/output/a.txt\",\"size\":5}\nfirst{\"path\":\"run/b\",\"size\":2}\n{}{\"end\":true}\n";
        let unpacked = |text: &str| {
            let mut received = 0;
            (unpack(&mut text.as_bytes(), &scratch.0, &mut received, &mut unwatched()), received)
        };
        assert_eq!(unpacked(sent), (Ok(true), 2));
        assert_eq!(fs::read_to_string(scratch.0.join("run/output/a.txt")).unwrap(), "first");
        assert_eq!(fs::read_to_string(scratch.0.join("run/b")).unwrap(), "{}");
        // Cut anywhere, it is the beginning of the same.
        for end in 0..sent.len() - 1 {
            assert_eq!(unpacked(&sent[..end]).0, Ok(false), "{:?}", &sent[..end]);
        }
    }

    #[test]
    fn keeps_no_file_outside_its_folder() {
        let dest = Path::new("/results");
        assert!(inside(dest, "run/output/a.txt").is_ok());
        for path in ["", "..", "../a", "run/../../a", "/etc/passwd"] {
            assert!(inside(dest, path).is_err(), "{path}");
        }
    }
}
