//! A `liatir` command: hands its work to the background Liatir (`helpers::command_host`), starting
//! one when none runs, prints what it reports and returns the command's exit status.
//!
//! The command itself runs no app and needs no display: only the background Liatir does. Ctrl+C or
//! a closed terminal ends the command, and the background Liatir then stops its run.

use super::command_host::{fingerprint, log_path, program, socket_path, Reply, Request, Started, HOST_FLAG};
use crate::bridge::headless::{print, print_failure, reserve_stdout, HeadlessCommand, HeadlessRequest, EXIT_ENVIRONMENT};
use fs2::FileExt;
use std::io::{BufRead, BufReader, Write};
use std::os::unix::net::UnixStream;
use std::os::unix::process::CommandExt;
use std::path::Path;
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

const ALREADY_OPEN: &str = "Liatir is already open on this computer. Close it, then run the command again.";

/// How often a command starts a background Liatir before it gives up.
const START_ATTEMPTS: u32 = 10;
/// How long a background Liatir may take to listen, Xvfb included.
const START_TIMEOUT: Duration = Duration::from_secs(120);
/// How long another Liatir may hold the lock without a socket before the command takes it for the
/// app: a background Liatir holds the lock and no socket only while it starts or ends.
const BUSY_WINDOW: Duration = Duration::from_secs(2);
/// How often in a row a background Liatir may close the connection before answering, which it does
/// only while it ends.
const CLOSED_ATTEMPTS: u32 = 200;

/// Runs `request` through the background Liatir and returns the exit status. `data_dir` is
/// Liatir's data folder, where the socket and the instance lock are.
pub fn run(request: HeadlessRequest, install_xvfb: bool, json: bool, data_dir: &Path) -> i32 {
    let fail = |message: &str, status: i32| {
        print_failure(message, status, json);
        status
    };
    // Before Xvfb's installation, whose package manager writes to standard output too.
    if let Err(error) = reserve_stdout() {
        return fail(&format!("cannot set up standard output: {error}"), EXIT_ENVIRONMENT);
    }
    let fingerprint = fingerprint();
    let asks_status = request == HeadlessRequest::Status;
    let command = HeadlessCommand {
        request,
        cwd: crate::bridge::open_files::launch_dir().to_string_lossy().into_owned(),
        json,
    };
    let request = Request {
        fingerprint: fingerprint.clone(),
        any_environment: asks_status,
        command: serde_json::to_value(&command).expect("a command serializes"),
    };
    let request = format!("{}\n", serde_json::to_string(&request).expect("a request serializes"));
    let socket = socket_path(data_dir);

    let mut said_waiting = false;
    let mut display_checked = false;
    let mut starts = 0;
    let mut closed = 0;
    loop {
        if let Ok(stream) = UnixStream::connect(&socket) {
            match follow(stream, &request, json, &mut said_waiting) {
                Followed::Exit(status) => return status,
                Followed::Retry => closed = 0,
                Followed::Closed => {
                    closed += 1;
                    if closed == CLOSED_ATTEMPTS {
                        return fail("the background Liatir keeps closing the connection.", EXIT_ENVIRONMENT);
                    }
                    std::thread::sleep(Duration::from_millis(50));
                }
            }
            continue;
        }
        if asks_status {
            // No background Liatir: nothing runs, and there is no reason to start one.
            print(nothing_running(json), false);
            return 0;
        }
        if !display_checked {
            if let Err(message) = super::xvfb::ensure_installed(install_xvfb) {
                return fail(&message, EXIT_ENVIRONMENT);
            }
            display_checked = true;
        }
        if starts == START_ATTEMPTS {
            return fail(&could_not_start(data_dir), EXIT_ENVIRONMENT);
        }
        starts += 1;
        match start_host(data_dir, &socket, &fingerprint) {
            Started::Ready => {}
            Started::Busy => {
                if !another_host_will_answer(&socket, data_dir) {
                    return fail(ALREADY_OPEN, EXIT_ENVIRONMENT);
                }
            }
            Started::Failed { status, error } => return fail(&error, status),
        }
    }
}

/// `liatir status` when no background Liatir runs, as the frontend reports it when it has no command
/// (`frontend/src/lib/headless/status.ts`).
fn nothing_running(json: bool) -> &'static str {
    if json {
        "{\n  \"status\": 0,\n  \"commands\": []\n}\n"
    } else {
        "No command is running.\n"
    }
}

enum Followed {
    Exit(i32),
    /// The background Liatir ran commands from another environment and has ended.
    Retry,
    /// It closed before answering: it is ending.
    Closed,
}

/// Sends the command and prints what the background Liatir reports until it ends.
fn follow(mut stream: UnixStream, request: &str, json: bool, said_waiting: &mut bool) -> Followed {
    if stream.write_all(request.as_bytes()).is_err() {
        return Followed::Closed;
    }
    let mut accepted = false;
    for line in BufReader::new(stream).lines() {
        let Ok(line) = line else { break };
        // A background Liatir of another version says only `wait` and `retry`, which every version
        // reads; anything else it might say is not for this command.
        let Ok(reply) = serde_json::from_str::<Reply>(&line) else { continue };
        match reply {
            Reply::Accepted => accepted = true,
            Reply::Wait => {
                if !json && !std::mem::replace(said_waiting, true) {
                    print(
                        "Waiting for the commands Liatir is running from another environment, such as another PATH, to finish.\n",
                        false,
                    );
                }
            }
            Reply::Retry => return Followed::Retry,
            Reply::Print { text, error } => print(&text, error),
            Reply::Exit { status } => return Followed::Exit(status),
        }
    }
    if accepted {
        print_failure("Liatir stopped before the command finished.", 1, json);
        Followed::Exit(1)
    } else {
        Followed::Closed
    }
}

/// Starts a background Liatir and reads the one line it reports when it listens or cannot.
fn start_host(data_dir: &Path, socket: &Path, fingerprint: &str) -> Started {
    let Some(program) = program() else {
        return Started::Failed { status: EXIT_ENVIRONMENT, error: "cannot find the Liatir program to start.".into() };
    };
    let mut command = Command::new(program);
    command
        .arg(HOST_FLAG)
        .arg(fingerprint)
        .arg(socket)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    // A session of its own: Ctrl+C in this terminal, or closing it, does not reach the commands of
    // other terminals the background Liatir runs.
    // SAFETY: setsid is async-signal-safe, which is all that may run between fork and exec.
    unsafe {
        command.pre_exec(|| match libc::setsid() {
            -1 => Err(std::io::Error::last_os_error()),
            _ => Ok(()),
        });
    }
    let mut child = match command.spawn() {
        Ok(child) => child,
        Err(error) => {
            return Started::Failed { status: EXIT_ENVIRONMENT, error: format!("cannot start Liatir: {error}") }
        }
    };
    let Some(stdout) = child.stdout.take() else { return Started::Failed { status: EXIT_ENVIRONMENT, error: could_not_start(data_dir) } };
    let (sender, receiver) = std::sync::mpsc::channel();
    std::thread::spawn(move || {
        let mut line = String::new();
        let _ = BufReader::new(stdout).read_line(&mut line);
        let _ = sender.send(line);
    });
    let started = receiver.recv_timeout(START_TIMEOUT).ok().and_then(|line| serde_json::from_str(&line).ok());
    started.unwrap_or_else(|| {
        let _ = child.kill();
        Started::Failed { status: EXIT_ENVIRONMENT, error: could_not_start(data_dir) }
    })
}

fn could_not_start(data_dir: &Path) -> String {
    format!("Liatir could not start in the background. Its log is {}.", log_path(data_dir).display())
}

/// After a background Liatir found the lock taken: whether another one answers, or the lock frees,
/// soon enough for the command to go on. The app holds the lock with no socket for as long as it is
/// open; a background Liatir only while it starts or ends.
fn another_host_will_answer(socket: &Path, data_dir: &Path) -> bool {
    let deadline = Instant::now() + BUSY_WINDOW;
    while Instant::now() < deadline {
        if UnixStream::connect(socket).is_ok() || lock_free(data_dir) {
            return true;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    false
}

/// Whether no Liatir holds the instance lock (`lock_instance` in `bridge::headless`).
fn lock_free(data_dir: &Path) -> bool {
    match std::fs::File::open(data_dir.join("liatir.lock")) {
        // Released when the file closes, at the end of this function.
        Ok(file) => file.try_lock_exclusive().is_ok(),
        Err(_) => true,
    }
}
