//! The server's half of a pipeline the app runs on a server (`.context/decisions/remote-runs.md`).
//!
//! The app reaches the server over SSH and runs `liatir --remote <verb> …` there, one short command
//! at a time (`bridge::remote` is its half). Nothing is kept open between two of them: a run's whole
//! state is its folder, `remote/runs/<run id>/` in Liatir's data folder, so the app may be closed, or
//! lose the connection, and ask again later. The run itself is a `liatir` command like any other,
//! started in a session of its own, which the background Liatir executes
//! (`frontend/src/lib/headless/runner.ts`).
//!
//! In the run's folder:
//! - `job.json`     what to run (`LiatirRemoteJob` in `@liatir/core`);
//! - `started`      exists once the run was started, which happens once;
//! - `lock`         locked while the run's process lives, which wrote its id there;
//! - `stopped`      exists once the app asked to stop it;
//! - `output.txt`, `errors.txt`  what it printed;
//! - `report.json`  how it went (`LiatirRemoteReport`);
//! - `exit`         exists once its process ended by itself.
//!
//! Input files are kept in `remote/files/<sha-256>/`, so a file used by several runs is sent once.

use super::command_client::{self, in_own_session, within};
use super::command_host::program;
use crate::bridge::headless::{print, print_failure, HeadlessRequest, EXIT_USAGE, REMOTE_FLAG};
use crate::bridge::remote::PROTOCOL;
use fs2::FileExt;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::ffi::OsStr;
use std::fs::{self, File, OpenOptions};
use std::io::{self, BufWriter, ErrorKind, Read, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};
use walkdir::WalkDir;

/// The workspace these runs work in, so they never mix with the ones made on the server itself.
const WORKSPACE: &str = "Runs from the app";
/// How long `status` waits for news before it answers that there is none.
const NEWS_WAIT: Duration = Duration::from_secs(50);
/// How long a run's process may take to start.
const START_WAIT: Duration = Duration::from_secs(10);
/// How long the background Liatir may take to end a stopped run before it counts as ended anyway.
const STOP_GRACE: Duration = Duration::from_secs(30);

/// The part of `LiatirRemoteJob` this module reads; the rest is the frontend's.
#[derive(Deserialize)]
struct Job {
    protocol: u32,
    files: Vec<JobFile>,
}

#[derive(Deserialize)]
struct JobFile {
    name: String,
    size: u64,
    sha256: String,
}

/// The part of `LiatirRemoteReport` this module reads.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Report {
    /// The folder that holds the folders of the runs.
    runs_root: PathBuf,
    /// The run and its steps, each with a folder there when it wrote something.
    run_ids: Vec<String>,
    /// Files that are in none of those folders.
    elsewhere: Vec<Elsewhere>,
}

#[derive(Deserialize)]
struct Elsewhere {
    path: PathBuf,
    /// The path the app gets it under, as if it were in the folder of the runs.
    #[serde(rename = "as")]
    name: String,
}

/// `LiatirRemoteStatus` in `@liatir/core`.
#[derive(Debug, Serialize)]
#[serde(tag = "state", rename_all = "kebab-case")]
enum Status {
    /// The run was never started here.
    Unknown,
    Running { lines: Vec<String> },
    /// `report` is absent when the run ended before it could write one; `error` then says why.
    Ended { lines: Vec<String>, report: Option<Value>, error: Option<String> },
}

/// Runs one `liatir --remote` command and returns its exit status.
pub fn serve(args: &[String], data_dir: &Path) -> i32 {
    let args: Vec<&str> = args.iter().map(String::as_str).collect();
    let folder = |id: &str| Run::new(&data_dir.join("remote"), id);
    let done = match args[..] {
        ["hello"] => hello().map(|_| 0),
        ["prepare", id] => folder(id).and_then(|run| prepare(&run, data_dir)),
        ["put", id, index] => folder(id).and_then(|run| put(&run, number(index)?)).map(|_| 0),
        ["start", id] => folder(id).and_then(|run| start(&run, id)).map(|_| 0),
        ["run", id] => folder(id).and_then(|run| execute(&run, data_dir)),
        ["status", id, seen] => folder(id).and_then(|run| status(&run, number(seen)?)).map(|_| 0),
        ["stop", id] => folder(id).and_then(|run| stop(&run)).map(|_| 0),
        ["fetch", id, skip] => folder(id).and_then(|run| fetch(&run, number(skip)?, &mut io::stdout().lock())).map(|_| 0),
        _ => {
            print_failure("the app asked for something this Liatir does not know. Update Liatir on the server.", EXIT_USAGE, false);
            return EXIT_USAGE;
        }
    };
    done.unwrap_or_else(|message| {
        print_failure(&message, 1, false);
        1
    })
}

fn number(text: &str) -> Result<usize, String> {
    text.parse().map_err(|_| format!("not a number: {text}"))
}

/// One run's folder.
struct Run {
    dir: PathBuf,
    files: PathBuf,
}

impl Run {
    fn new(root: &Path, id: &str) -> Result<Self, String> {
        if !is_run_id(id) {
            return Err(format!("not a run: {id}"));
        }
        Ok(Self { dir: root.join("runs").join(id), files: root.join("files") })
    }

    fn path(&self, name: &str) -> PathBuf {
        self.dir.join(name)
    }

    fn job(&self) -> Result<Job, String> {
        let text = fs::read_to_string(self.path("job.json")).map_err(|e| format!("cannot read the run: {e}"))?;
        serde_json::from_str(&text).map_err(|e| format!("cannot read the run: {e}"))
    }

    /// Whether the run's process lives. It holds the lock until it ends, however it ends.
    fn running(&self) -> bool {
        File::open(self.path("lock")).is_ok_and(|lock| lock.try_lock_exclusive().is_err())
    }

    fn report(&self) -> Option<Value> {
        serde_json::from_str(&fs::read_to_string(self.path("report.json")).ok()?).ok()
    }

    fn state(&self, seen: usize) -> Status {
        if !self.path("started").exists() {
            return Status::Unknown;
        }
        // Whether it ended, then what it printed: a line printed in between is in the answer.
        let ended = self.ended();
        let output = fs::read(self.path("output.txt")).unwrap_or_default();
        let output = String::from_utf8_lossy(&output);
        // A last line without its end is still being written.
        let whole = if ended { &output[..] } else { &output[..output.rfind('\n').map_or(0, |end| end + 1)] };
        let lines = whole.lines().skip(seen).map(str::to_string).collect();
        if !ended {
            return Status::Running { lines };
        }
        let report = self.report();
        let error = match report {
            Some(_) => None,
            None => Some(self.last_error().unwrap_or_else(|| "The run stopped on the server before it finished.".into())),
        };
        Status::Ended { lines, report, error }
    }

    fn ended(&self) -> bool {
        if self.running() {
            return false;
        }
        if self.path("exit").exists() || self.report().is_some() {
            return true;
        }
        // Stopping ends the run's process at once; the background Liatir then ends the run itself,
        // and writes the report last. Without `stopped`, the process died, as when the server restarts.
        let stopped = fs::metadata(self.path("stopped")).and_then(|file| file.modified());
        !stopped.is_ok_and(|at| at.elapsed().is_ok_and(|time| time < STOP_GRACE))
    }

    /// The last thing the run's process said went wrong.
    fn last_error(&self) -> Option<String> {
        let errors = fs::read(self.path("errors.txt")).ok()?;
        let errors = String::from_utf8_lossy(&errors);
        let line = errors.lines().rev().find(|line| !line.trim().is_empty())?;
        Some(line.trim_start_matches("liatir: ").to_string())
    }
}

/// Run ids name folders, so nothing else may pass for one.
fn is_run_id(id: &str) -> bool {
    id.bytes().all(|byte| byte.is_ascii_hexdigit() || byte == b'-') && uuid::Uuid::parse_str(id).is_ok()
}

impl JobFile {
    /// Where the file is kept. Its name is kept too: tools go by a file's ending.
    fn path(&self, files: &Path) -> Result<PathBuf, String> {
        let hash = self.sha256.len() == 64 && self.sha256.bytes().all(|byte| byte.is_ascii_hexdigit());
        let plain_name = Path::new(&self.name).file_name() == Some(OsStr::new(&self.name));
        if !hash || !plain_name {
            return Err(format!("not a file the server can keep: {}", self.name));
        }
        Ok(files.join(&self.sha256).join(&self.name))
    }
}

/// Says which Liatir this is.
fn hello() -> Result<(), String> {
    print_json(&serde_json::json!({ "protocol": PROTOCOL, "version": env!("CARGO_PKG_VERSION") }))
}

fn print_json<T: Serialize>(value: &T) -> Result<(), String> {
    let text = serde_json::to_string(value).map_err(|e| e.to_string())?;
    print(&format!("{text}\n"), false);
    Ok(())
}

/// Takes the run from standard input, and checks that this server has everything it needs before
/// its files are sent, which may take long.
fn prepare(run: &Run, data_dir: &Path) -> Result<i32, String> {
    let mut text = String::new();
    io::stdin().read_to_string(&mut text).map_err(|e| format!("cannot read the run: {e}"))?;
    let job: Job = serde_json::from_str(&text).map_err(|e| format!("cannot read the run: {e}"))?;
    if job.protocol != PROTOCOL {
        return Err("Liatir on the server and Liatir on this computer are too different. Update both.".into());
    }
    for file in &job.files {
        file.path(&run.files)?;
    }
    fs::create_dir_all(&run.dir)
        .and_then(|_| fs::write(run.path("job.json"), text))
        .map_err(|e| format!("cannot save the run on the server: {e}"))?;
    let request = HeadlessRequest::RemoteCheck { job: text_of(&run.path("job.json"))? };
    Ok(command_client::run(request, false, false, data_dir))
}

/// Takes one of the run's files from standard input, unless the server already has it.
fn put(run: &Run, index: usize) -> Result<(), String> {
    let job = run.job()?;
    let file = job.files.get(index).ok_or("the run has no such file.")?;
    store(file, &run.files, &mut io::stdin().lock())
}

fn store(file: &JobFile, files: &Path, input: &mut impl Read) -> Result<(), String> {
    let path = file.path(files)?;
    if path.is_file() {
        return Ok(());
    }
    let dir = files.join(&file.sha256);
    let failed = |e: io::Error| format!("cannot save {} on the server: {e}", file.name);
    fs::create_dir_all(&dir).map_err(failed)?;
    if fs2::available_space(&dir).is_ok_and(|space| space < file.size) {
        return Err(format!("the server's disk has no room for {}.", file.name));
    }
    // Written under another name, so that a file with its own name is always whole.
    let part = dir.join(format!("{}.part", uuid::Uuid::new_v4()));
    let written = write_hashed(input, &part).map_err(failed).and_then(|hash| {
        if hash == file.sha256.to_ascii_lowercase() {
            fs::rename(&part, &path).map_err(failed)
        } else {
            Err(format!("{} did not arrive whole.", file.name))
        }
    });
    if written.is_err() {
        let _ = fs::remove_file(&part);
    }
    written
}

/// Writes `input` to `path` and returns the SHA-256 of what it wrote.
fn write_hashed(input: &mut impl Read, path: &Path) -> io::Result<String> {
    let mut output = File::create(path)?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0; 1 << 20];
    loop {
        let read = match input.read(&mut buffer) {
            Ok(0) => break,
            Ok(read) => read,
            Err(e) if e.kind() == ErrorKind::Interrupted => continue,
            Err(e) => return Err(e),
        };
        hasher.update(&buffer[..read]);
        output.write_all(&buffer[..read])?;
    }
    Ok(format!("{:x}", hasher.finalize()))
}

/// Starts the run, once, in a session of its own, so that it goes on when the connection closes.
fn start(run: &Run, id: &str) -> Result<(), String> {
    let job = run.job()?;
    for file in &job.files {
        if !file.path(&run.files)?.is_file() {
            return Err(format!("{} is not on the server.", file.name));
        }
    }
    let started = run.path("started");
    match OpenOptions::new().write(true).create_new(true).open(&started) {
        Ok(_) => {}
        Err(e) if e.kind() == ErrorKind::AlreadyExists => return Ok(()),
        Err(e) => return Err(format!("cannot start the run: {e}")),
    }
    let spawned = (|| {
        let program = program().ok_or_else(|| io::Error::other("cannot find the Liatir program"))?;
        let mut command = Command::new(program);
        command
            .args([REMOTE_FLAG, "run", id])
            .stdin(Stdio::null())
            .stdout(File::create(run.path("output.txt"))?)
            .stderr(File::create(run.path("errors.txt"))?);
        in_own_session(&mut command);
        command.spawn()
    })();
    if let Err(e) = spawned {
        let _ = fs::remove_file(&started);
        return Err(format!("cannot start the run: {e}"));
    }
    // Once its process holds the lock, `status` can tell that it runs.
    if within(START_WAIT, || run.running() || run.path("exit").exists()) {
        Ok(())
    } else {
        Err("the run did not start on the server.".into())
    }
}

/// The run's own process: hands it to the background Liatir and waits until it ends.
fn execute(run: &Run, data_dir: &Path) -> Result<i32, String> {
    let failed = |e: io::Error| format!("cannot start the run: {e}");
    let mut lock = OpenOptions::new().create(true).truncate(false).write(true).open(run.path("lock")).map_err(failed)?;
    lock.lock_exclusive().map_err(failed)?;
    write!(lock, "{}", std::process::id()).map_err(failed)?;
    let files = run.job()?.files.iter().map(|file| text_of(&file.path(&run.files)?)).collect::<Result<_, _>>()?;
    let request = HeadlessRequest::RemoteRun {
        job: text_of(&run.path("job.json"))?,
        report: text_of(&run.path("report.json"))?,
        files,
        workspace: WORKSPACE.into(),
    };
    let status = command_client::run(request, false, false, data_dir);
    fs::write(run.path("exit"), status.to_string()).map_err(failed)?;
    // Held until here: a run whose process lives has not ended.
    drop(lock);
    Ok(status)
}

fn text_of(path: &Path) -> Result<String, String> {
    path.to_str().map(str::to_string).ok_or_else(|| "Liatir's data folder on the server has a name Liatir cannot use.".into())
}

/// Says how the run is doing, with the lines it printed after the first `seen`, as soon as there is
/// news: the app asks again at once, so it hears quickly without asking often.
fn status(run: &Run, seen: usize) -> Result<(), String> {
    let deadline = Instant::now() + NEWS_WAIT;
    loop {
        let state = run.state(seen);
        let no_news = matches!(&state, Status::Running { lines } if lines.is_empty());
        if !no_news || Instant::now() >= deadline {
            return print_json(&state);
        }
        std::thread::sleep(Duration::from_millis(500));
    }
}

/// Stops the run as Ctrl+C would: its process ends, and the background Liatir then stops the run.
fn stop(run: &Run) -> Result<(), String> {
    File::create(run.path("stopped")).map_err(|e| format!("cannot stop the run: {e}"))?;
    if run.running() {
        let pid = fs::read_to_string(run.path("lock")).ok().and_then(|text| text.trim().parse::<i32>().ok());
        if let Some(pid) = pid.filter(|pid| *pid > 0) {
            // SAFETY: kill only sends a signal, to the process that holds this run's lock.
            unsafe { libc::kill(pid, libc::SIGTERM) };
        }
    }
    Ok(())
}

/// Sends every file of the run, after the first `skip`, which the app already has: a line with the
/// bytes all of them hold, then for each a line with its path and size, and its bytes, then a last
/// line. The run has ended, so the files and their order are always the same.
fn fetch(run: &Run, skip: usize, output: &mut impl Write) -> Result<(), String> {
    let report = run.report().ok_or("the run has nothing to send yet.")?;
    let report: Report = serde_json::from_value(report).map_err(|e| format!("cannot read the run's report: {e}"))?;
    let failed = |e: io::Error| format!("cannot send the results: {e}");
    let mut output = BufWriter::with_capacity(1 << 20, output);
    let run_ids = report.run_ids.iter().filter(|id| is_run_id(id));
    let folders = run_ids.map(|id| (report.runs_root.join(id), id.as_str()));
    let elsewhere = report.elsewhere.iter().map(|file| (file.path.clone(), file.name.as_str()));
    let files: Vec<(PathBuf, PathBuf, u64)> =
        folders.chain(elsewhere).flat_map(|(root, name)| files_in(&root, name)).collect();
    let line = |value: Value| format!("{value}\n");
    let total: u64 = files.iter().skip(skip).map(|(_, _, size)| size).sum();
    output.write_all(line(serde_json::json!({ "total": total })).as_bytes()).map_err(failed)?;
    for (path, name, size) in files.iter().skip(skip) {
        let name = name.to_str().ok_or_else(|| format!("cannot send {}: its name is not text.", path.display()))?;
        output.write_all(line(serde_json::json!({ "path": name, "size": size })).as_bytes()).map_err(failed)?;
        let copied = io::copy(&mut File::open(path).map_err(failed)?.take(*size), &mut output).map_err(failed)?;
        if copied != *size {
            return Err(format!("{name} changed while it was sent."));
        }
    }
    output.write_all(line(serde_json::json!({ "end": true })).as_bytes()).map_err(failed)?;
    output.flush().map_err(failed)
}

/// The files in the folder `root`, or `root` itself when it is a file: their path, the path they are
/// sent under, where `root` is `name`, and their size.
fn files_in(root: &Path, name: &str) -> Vec<(PathBuf, PathBuf, u64)> {
    WalkDir::new(root)
        .sort_by_file_name()
        .into_iter()
        .filter_map(Result::ok)
        .filter(|entry| entry.file_type().is_file())
        .filter_map(|entry| {
            let inner = entry.path().strip_prefix(root).ok()?;
            // Joining nothing would add a slash to the name of a file.
            let sent = if inner.as_os_str().is_empty() { PathBuf::from(name) } else { Path::new(name).join(inner) };
            Some((entry.path().to_path_buf(), sent, entry.metadata().ok()?.len()))
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    const ID: &str = "0b7f3a4e-5c7e-4a52-9d3f-6f0c7f1f2a11";

    /// A folder of its own for one test, removed at the end.
    struct Scratch(PathBuf);

    impl Scratch {
        fn new() -> Self {
            let dir = std::env::temp_dir().join(format!("liatir-remote-{}", uuid::Uuid::new_v4()));
            fs::create_dir_all(&dir).unwrap();
            Self(dir)
        }

        fn run(&self) -> Run {
            let run = Run::new(&self.0, ID).unwrap();
            fs::create_dir_all(&run.dir).unwrap();
            run
        }
    }

    impl Drop for Scratch {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn sha256(text: &str) -> String {
        format!("{:x}", Sha256::digest(text))
    }

    fn file(name: &str, sha256: &str) -> JobFile {
        JobFile { name: name.into(), size: 5, sha256: sha256.into() }
    }

    #[test]
    fn only_a_run_id_names_a_run() {
        assert!(Run::new(Path::new("/x"), ID).is_ok());
        for id in ["", "..", "../other", "a/b", "{0b7f3a4e-5c7e-4a52-9d3f-6f0c7f1f2a11}"] {
            assert!(Run::new(Path::new("/x"), id).is_err(), "{id}");
        }
    }

    #[test]
    fn a_file_stays_in_its_folder() {
        let files = Path::new("/files");
        let hash = sha256("reads");
        assert!(file("reads.fastq", &hash).path(files).is_ok());
        for name in ["", ".", "..", "../reads", "a/reads", "/etc/passwd"] {
            assert!(file(name, &hash).path(files).is_err(), "{name}");
        }
        assert!(file("reads.fastq", "../../../etc").path(files).is_err());
    }

    #[test]
    fn keeps_a_file_only_when_it_arrived_whole() {
        let scratch = Scratch::new();
        let reads = file("reads.fastq", &sha256("reads"));
        let path = reads.path(&scratch.0).unwrap();
        assert!(store(&reads, &scratch.0, &mut "rea".as_bytes()).unwrap_err().contains("did not arrive whole"));
        assert!(!path.exists());
        assert_eq!(fs::read_dir(path.parent().unwrap()).unwrap().count(), 0);
        store(&reads, &scratch.0, &mut "reads".as_bytes()).unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "reads");
        // It is there already, so nothing is read.
        store(&reads, &scratch.0, &mut "other".as_bytes()).unwrap();
        assert_eq!(fs::read_to_string(&path).unwrap(), "reads");
    }

    #[test]
    fn tells_how_a_run_is_doing() {
        let scratch = Scratch::new();
        let run = scratch.run();
        assert!(matches!(run.state(0), Status::Unknown));

        fs::write(run.path("started"), "").unwrap();
        fs::write(run.path("output.txt"), "one\ntwo\nhalf a li").unwrap();
        let lock = File::create(run.path("lock")).unwrap();
        lock.lock_exclusive().unwrap();
        assert!(matches!(run.state(1), Status::Running { lines } if lines == ["two"]));

        // Its process died without a word.
        drop(lock);
        assert!(matches!(run.state(0), Status::Ended { report: None, error: Some(error), lines }
            if error.contains("stopped on the server") && lines.len() == 3));

        fs::write(run.path("errors.txt"), "noise\nliatir: no display\n\n").unwrap();
        assert!(matches!(run.state(0), Status::Ended { error: Some(error), .. } if error == "no display"));

        // Stopped: not ended until the background Liatir has written the report.
        fs::write(run.path("stopped"), "").unwrap();
        assert!(matches!(run.state(0), Status::Running { .. }));
        fs::write(run.path("report.json"), "{\"half").unwrap();
        assert!(matches!(run.state(0), Status::Running { .. }));
        fs::write(run.path("report.json"), "{}").unwrap();
        assert!(matches!(run.state(0), Status::Ended { report: Some(_), error: None, .. }));
    }

    #[test]
    fn sends_the_results_from_where_the_app_left_off() {
        let scratch = Scratch::new();
        let run = scratch.run();
        let root = scratch.0.join("results");
        fs::create_dir_all(root.join(ID).join("output")).unwrap();
        fs::write(root.join(ID).join("output").join("a.txt"), "first").unwrap();
        fs::write(root.join(ID).join("steps.json"), "{}").unwrap();
        fs::write(root.join("secret.txt"), "not a run's").unwrap();
        let plugin = scratch.0.join("plugin.txt");
        fs::write(&plugin, "third").unwrap();
        let report = serde_json::json!({
            "runsRoot": root,
            "runIds": [ID, "../results"],
            "elsewhere": [{ "path": plugin, "as": format!("{ID}/files/1/plugin.txt") }],
        });
        fs::write(run.path("report.json"), report.to_string()).unwrap();

        let sent = |skip| {
            let mut output = Vec::new();
            fetch(&run, skip, &mut output).unwrap();
            String::from_utf8(output).unwrap()
        };
        let first = format!("{{\"path\":\"{ID}/output/a.txt\",\"size\":5}}\nfirst");
        let second = format!("{{\"path\":\"{ID}/steps.json\",\"size\":2}}\n{{}}");
        let third = format!("{{\"path\":\"{ID}/files/1/plugin.txt\",\"size\":5}}\nthird");
        assert_eq!(sent(0), format!("{{\"total\":12}}\n{first}{second}{third}{{\"end\":true}}\n"));
        assert_eq!(sent(1), format!("{{\"total\":7}}\n{second}{third}{{\"end\":true}}\n"));
    }

    #[test]
    fn answers_in_the_words_of_the_shared_contract() {
        let json = |status: &Status| serde_json::to_string(status).unwrap();
        assert_eq!(json(&Status::Unknown), r#"{"state":"unknown"}"#);
        assert_eq!(json(&Status::Running { lines: vec!["x".into()] }), r#"{"state":"running","lines":["x"]}"#);
        assert_eq!(
            json(&Status::Ended { lines: vec![], report: None, error: Some("e".into()) }),
            r#"{"state":"ended","lines":[],"report":null,"error":"e"}"#,
        );
    }
}
