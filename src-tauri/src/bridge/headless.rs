//! `liatir run` and the other commands that use Liatir without its window.
//!
//! Only the command line is handled here. The work happens in the frontend, which owns the pipeline
//! engine (see `.context/decisions/headless-cli-linux-only.md`): Rust decides before anything starts
//! whether this launch is a command, and hands it to the background Liatir that runs the commands of
//! this Linux user (`helpers::command_client`, `helpers::command_host`). There the frontend takes
//! each command, prints through the commands below and finishes it with the status it chooses. The
//! shape of a command is `LiatirHeadlessCommand` in `packages/liatir-core/src/headless.ts`.

use crate::helpers::command_host::{CommandHost, HostBatch, HOST_FLAG};
use fs2::FileExt;
use serde::Serialize;
use std::fs::{File, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex, OnceLock};
use tauri::State;

/// Exit statuses; their meanings are `LIATIR_HEADLESS_EXIT` in `@liatir/core`.
pub const EXIT_USAGE: i32 = 2;
pub const EXIT_ENVIRONMENT: i32 = 3;

/// The flag of the commands the app runs on a server over SSH (`helpers::remote_server`). Not part
/// of the public grammar: only the app and a run started by it use it.
pub const REMOTE_FLAG: &str = "--remote";

/// `LIATIR_PARALLEL_RUNS_MAX` in `@liatir/core`; a test keeps the two equal.
pub const MAX_PARALLEL_RUNS: u32 = 64;

const WORKSPACE: &str = "--workspace <name>";
const INPUT: &str = "--input <name>=<value>";
const INSTALL_XVFB: &str = "--install-xvfb";
const JSON: &str = "--json";
const PARALLEL_RUNS: &str = "--parallel-runs <number>";

/// One command of the grammar. The usage text and the documentation test both read this list, so a
/// command cannot be added without appearing in both.
pub struct CommandSpec {
    /// The words that select it, such as `["models", "install"]`.
    pub words: &'static [&'static str],
    pub argument: Option<&'static str>,
    pub flags: &'static [&'static str],
    pub summary: &'static str,
}

pub const COMMANDS: &[CommandSpec] = &[
    CommandSpec {
        words: &["run"],
        argument: Some("<name>"),
        flags: &[WORKSPACE, INPUT, INSTALL_XVFB, JSON],
        summary: "Run a tool, AI Tool, Plugin, Script, External Workflow or saved pipeline.",
    },
    CommandSpec {
        words: &["help"],
        argument: Some("<name>"),
        flags: &[WORKSPACE, INSTALL_XVFB, JSON],
        summary: "List the inputs `liatir run <name>` takes.",
    },
    CommandSpec {
        words: &["list"],
        argument: None,
        flags: &[WORKSPACE, INSTALL_XVFB, JSON],
        summary: "List what `liatir run` can run, and the AI Models.",
    },
    CommandSpec {
        words: &["models", "install"],
        argument: Some("<name>"),
        flags: &[INSTALL_XVFB, JSON],
        summary: "Install an AI Model.",
    },
    CommandSpec {
        words: &["plugins", "import"],
        argument: Some("<file.lia>"),
        flags: &[INSTALL_XVFB, JSON],
        summary: "Import a Plugin.",
    },
    CommandSpec {
        words: &["pipelines", "import"],
        argument: Some("<file>"),
        flags: &[WORKSPACE, INSTALL_XVFB, JSON],
        summary: "Import a pipeline exported from the Pipelines page.",
    },
    CommandSpec {
        words: &["settings"],
        argument: None,
        flags: &[PARALLEL_RUNS, INSTALL_XVFB, JSON],
        summary: "Show the settings of the command line, or change one.",
    },
    CommandSpec {
        words: &["status"],
        argument: None,
        flags: &[JSON],
        summary: "Show the commands Liatir is running, and those waiting.",
    },
];

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct HeadlessInput {
    pub name: String,
    pub value: String,
}

/// `LiatirHeadlessRequest` in `@liatir/core`.
#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "command", rename_all = "kebab-case")]
pub enum HeadlessRequest {
    Run {
        name: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        workspace: Option<String>,
        inputs: Vec<HeadlessInput>,
    },
    Help {
        name: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        workspace: Option<String>,
    },
    List {
        #[serde(skip_serializing_if = "Option::is_none")]
        workspace: Option<String>,
    },
    ModelsInstall { name: String },
    PluginsImport { file: String },
    PipelinesImport {
        file: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        workspace: Option<String>,
    },
    Settings {
        #[serde(rename = "parallelRuns", skip_serializing_if = "Option::is_none")]
        parallel_runs: Option<u32>,
    },
    Status,
    /// Whether this server can run a pipeline the app wants to send (`helpers::remote_server`).
    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    RemoteCheck { job: String },
    /// Runs a pipeline the app sent.
    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    RemoteRun { job: String, report: String, files: Vec<String>, workspace: String },
}

/// `LiatirHeadlessCommand` in `@liatir/core`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct HeadlessCommand {
    #[serde(flatten)]
    pub request: HeadlessRequest,
    pub cwd: String,
    pub json: bool,
}

/// What this launch is.
#[derive(Debug, PartialEq)]
pub enum Launch {
    /// The app as usual: no arguments, a `.lia` file, `--autostart` or a link.
    Window,
    /// `liatir --help`: print the usage and exit, starting nothing.
    Usage,
    /// A wrong command line: report it and exit with [`EXIT_USAGE`], starting nothing.
    Refused { message: String, json: bool },
    Headless { request: HeadlessRequest, install_xvfb: bool, json: bool },
    /// The background Liatir a command started (`helpers::command_host`), with what it is given:
    /// the environment fingerprint of the command that started it, and the socket to listen on.
    Host { fingerprint: String, socket: PathBuf },
    /// A command the app runs on this server, with its words (`helpers::remote_server`).
    Remote(Vec<String>),
}

/// Reads the launch arguments, without the program name.
pub fn parse(args: &[String]) -> Launch {
    let Some(first) = args.first() else { return Launch::Window };
    if let [flag, fingerprint, socket] = args {
        if flag == HOST_FLAG {
            return Launch::Host { fingerprint: fingerprint.clone(), socket: PathBuf::from(socket) };
        }
    }
    if first == REMOTE_FLAG {
        return Launch::Remote(args[1..].to_vec());
    }
    if matches!(first.as_str(), "--help" | "-h") || (first == "help" && args.len() == 1) {
        return Launch::Usage;
    }
    if !COMMANDS.iter().any(|spec| spec.words[0] == first.as_str()) {
        return Launch::Window;
    }
    // A command line that does not parse cannot say reliably where `--json` stands, so any
    // `--json` in it asks for the refusal as JSON.
    parse_command(args).unwrap_or_else(|message| Launch::Refused { message, json: args.iter().any(|arg| arg == JSON) })
}

fn parse_command(args: &[String]) -> Result<Launch, String> {
    let spec = COMMANDS
        .iter()
        .find(|spec| args.len() >= spec.words.len() && spec.words.iter().zip(args).all(|(w, a)| w == a))
        .ok_or_else(|| {
            let known: Vec<String> = COMMANDS
                .iter()
                .filter(|spec| spec.words[0] == args[0])
                .map(|spec| format!("liatir {}", spec.words.join(" ")))
                .collect();
            format!("unknown command `liatir {}`. Did you mean {}?", args.join(" "), known.join(" or "))
        })?;
    let command = format!("liatir {}", spec.words.join(" "));
    let accepts = |flag: &str| spec.flags.iter().any(|accepted| accepted.split(' ').next() == Some(flag));

    let mut argument: Option<String> = None;
    let mut workspace: Option<String> = None;
    let mut inputs = Vec::new();
    let mut parallel_runs: Option<u32> = None;
    let mut install_xvfb = false;
    let mut json = false;
    let mut rest = args[spec.words.len()..].iter();
    while let Some(arg) = rest.next() {
        if !arg.starts_with("--") {
            if argument.is_some() || spec.argument.is_none() {
                return Err(format!("`{command}` does not take `{arg}`."));
            }
            argument = Some(arg.clone());
            continue;
        }
        let (flag, inline) = match arg.split_once('=') {
            Some((flag, value)) => (flag, Some(value.to_string())),
            None => (arg.as_str(), None),
        };
        if !accepts(flag) {
            return Err(format!("`{command}` does not accept `{flag}`."));
        }
        if flag == INSTALL_XVFB || flag == JSON {
            if inline.is_some() {
                return Err(format!("`{flag}` takes no value."));
            }
            if flag == JSON {
                json = true;
            } else {
                install_xvfb = true;
            }
            continue;
        }
        let value = match inline {
            Some(value) => value,
            None => rest.next().cloned().ok_or_else(|| format!("`{flag}` needs a value."))?,
        };
        if flag == "--workspace" {
            if workspace.is_some() {
                return Err("`--workspace` was given twice.".into());
            }
            if value.trim().is_empty() {
                return Err("`--workspace` needs a name.".into());
            }
            workspace = Some(value);
        } else if flag == "--parallel-runs" {
            if parallel_runs.is_some() {
                return Err("`--parallel-runs` was given twice.".into());
            }
            let number = value.trim().parse::<u32>().ok().filter(|n| (1..=MAX_PARALLEL_RUNS).contains(n));
            parallel_runs = Some(number.ok_or_else(|| {
                format!("`--parallel-runs` must be a whole number from 1 to {MAX_PARALLEL_RUNS}, not `{value}`.")
            })?);
        } else {
            let (name, value) = value
                .split_once('=')
                .filter(|(name, _)| !name.trim().is_empty())
                .ok_or_else(|| format!("`--input {value}` must have the form <name>=<value>."))?;
            inputs.push(HeadlessInput { name: name.trim().to_string(), value: value.to_string() });
        }
    }

    let argument = argument.unwrap_or_default();
    if let Some(placeholder) = spec.argument.filter(|_| argument.trim().is_empty()) {
        return Err(format!("`{command}` needs {placeholder}."));
    }
    let request = match spec.words {
        ["run"] => HeadlessRequest::Run { name: argument, workspace, inputs },
        ["help"] => HeadlessRequest::Help { name: argument, workspace },
        ["list"] => HeadlessRequest::List { workspace },
        ["models", "install"] => HeadlessRequest::ModelsInstall { name: argument },
        ["plugins", "import"] => HeadlessRequest::PluginsImport { file: argument },
        ["pipelines", "import"] => HeadlessRequest::PipelinesImport { file: argument, workspace },
        ["settings"] => HeadlessRequest::Settings { parallel_runs },
        ["status"] => HeadlessRequest::Status,
        _ => unreachable!("every command in COMMANDS has a request"),
    };
    Ok(Launch::Headless { request, install_xvfb, json })
}

pub fn usage() -> String {
    let mut text = String::from("Liatir on the command line, on Linux.\n\nUsage:\n");
    for spec in COMMANDS {
        let mut line = format!("  liatir {}", spec.words.join(" "));
        if let Some(argument) = spec.argument {
            line.push(' ');
            line.push_str(argument);
        }
        for flag in spec.flags {
            line.push_str(&format!(" [{flag}]"));
        }
        text.push_str(&line);
        text.push('\n');
    }
    text.push('\n');
    for spec in COMMANDS {
        text.push_str(&format!("  {:<20} {}\n", spec.words.join(" "), spec.summary));
    }
    text.push_str(concat!(
        "\n",
        "  --workspace <name>      The workspace to use, created if it does not exist.\n",
        "                          Without it, the workspace opened last.\n",
        "  --input <name>=<value>  One input, named as `liatir help <name>` lists it.\n",
        "                          A file input takes a path.\n",
        "  --install-xvfb          With no display, install Xvfb without asking if it is missing.\n",
        "  --json                  Print the outcome as one JSON document, for scripts.\n",
        "  --parallel-runs <number>\n",
        "                          How many commands run at once, from 1 to 64. 1, the default,\n",
        "                          runs them one after another; AI Models always do.\n",
        "\n",
        "Exit status: 0 done, 1 failed, 2 wrong command line, 3 cannot run on this machine now.\n",
        "Documentation: https://liatir.com/command-line/overview\n",
    ));
    text
}

/// The commands this process runs when it is the background Liatir; empty in the app.
#[derive(Default)]
pub struct HeadlessState(OnceLock<Arc<CommandHost>>);

impl HeadlessState {
    /// Makes this process the background Liatir. Called once, from setup.
    pub fn serve(&self, host: Arc<CommandHost>) {
        let _ = self.0.set(host);
    }

    fn host(&self) -> Result<&Arc<CommandHost>, String> {
        self.0.get().ok_or_else(|| "Liatir is not running commands.".to_string())
    }
}

/// Holds Liatir's data while this process runs; see [`lock_instance`].
pub struct InstanceLock(#[allow(dead_code)] File);

/// Why this process may not use Liatir's data now.
pub enum LockError {
    /// Another Liatir process holds it.
    Busy,
    Unavailable(String),
}

/// Makes this process the only Liatir using its data. The open app and a `liatir run` would
/// otherwise both rewrite the same workspace files, each losing the other's changes. The lock is
/// released when the process ends, however it ends.
pub fn lock_instance(app_data_dir: &Path) -> Result<InstanceLock, LockError> {
    std::fs::create_dir_all(app_data_dir).map_err(|e| LockError::Unavailable(e.to_string()))?;
    let file = OpenOptions::new()
        .create(true)
        .truncate(false)
        .write(true)
        .open(app_data_dir.join("liatir.lock"))
        .map_err(|e| LockError::Unavailable(e.to_string()))?;
    match file.try_lock_exclusive() {
        Ok(()) => Ok(InstanceLock(file)),
        Err(e) if e.raw_os_error() == fs2::lock_contended_error().raw_os_error() => Err(LockError::Busy),
        Err(e) => Err(LockError::Unavailable(e.to_string())),
    }
}

/// Standard output as the command found it, kept for what the command prints; see
/// [`reserve_stdout`].
static OUTPUT: OnceLock<Mutex<File>> = OnceLock::new();

/// Keeps standard output for the command's own output, and points the process's standard output
/// at standard error. Whatever else writes there, such as a tool Liatir runs or a library, then
/// lands with the messages instead of between the lines a script reads, where one stray byte would
/// break a `--json` document. Called once, before the command starts anything.
#[cfg(target_os = "linux")]
pub fn reserve_stdout() -> std::io::Result<()> {
    use std::os::fd::AsFd;
    let output = std::io::stdout().as_fd().try_clone_to_owned()?;
    // SAFETY: both are the process's own standard descriptors, open for as long as it runs.
    if unsafe { libc::dup2(libc::STDERR_FILENO, libc::STDOUT_FILENO) } < 0 {
        return Err(std::io::Error::last_os_error());
    }
    let _ = OUTPUT.set(Mutex::new(File::from(output)));
    Ok(())
}

/// Prints to the command's terminal: standard error when `error`, otherwise the standard output
/// [`reserve_stdout`] kept.
pub fn print(text: &str, error: bool) {
    // A closed terminal must not stop the run; the Result is saved either way.
    if error {
        let mut stderr = std::io::stderr().lock();
        let _ = stderr.write_all(text.as_bytes()).and_then(|_| stderr.flush());
    } else if let Some(output) = OUTPUT.get() {
        let _ = output.lock().unwrap_or_else(std::sync::PoisonError::into_inner).write_all(text.as_bytes());
    } else {
        let mut stdout = std::io::stdout().lock();
        let _ = stdout.write_all(text.as_bytes()).and_then(|_| stdout.flush());
    }
}

/// Reports a command that ends without the background Liatir reporting it: the message on standard
/// error and, with `--json`, the document scripts read on standard output
/// (`LiatirHeadlessFailureJson` in `@liatir/core`).
pub fn print_failure(message: &str, status: i32, json: bool) {
    print(&format!("liatir: {message}\n"), true);
    if json {
        #[derive(Serialize)]
        struct Failure<'a> {
            status: i32,
            error: &'a str,
        }
        let document = serde_json::to_string_pretty(&Failure { status, error: message }).expect("a failure serializes");
        print(&format!("{document}\n"), false);
    }
}

/// Hands the frontend the commands that arrived and the ones whose terminal went away since it last
/// asked (`LiatirHeadlessHostBatch` in `@liatir/core`). `None` for the app.
#[tauri::command]
pub fn lia_headless_take(state: State<'_, HeadlessState>) -> Option<HostBatch> {
    state.0.get().map(|host| host.take())
}

/// Prints one block of a command's output on its terminal.
#[tauri::command]
pub fn lia_headless_print(state: State<'_, HeadlessState>, id: u64, text: String, error: bool) -> Result<(), String> {
    state.host()?.print(id, text, error);
    Ok(())
}

/// Ends a command with its exit status. The background Liatir ends after its last command.
#[tauri::command]
pub fn lia_headless_finish(state: State<'_, HeadlessState>, id: u64, status: i32) -> Result<(), String> {
    state.host()?.finish(id, status);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(line: &[&str]) -> Vec<String> {
        line.iter().map(|arg| arg.to_string()).collect()
    }

    fn headless(line: &[&str]) -> (HeadlessRequest, bool, bool) {
        match parse(&args(line)) {
            Launch::Headless { request, install_xvfb, json } => (request, install_xvfb, json),
            other => panic!("{line:?} parsed as {other:?}"),
        }
    }

    fn error(line: &[&str]) -> String {
        match parse(&args(line)) {
            Launch::Refused { message, .. } => message,
            other => panic!("{line:?} parsed as {other:?}"),
        }
    }

    #[test]
    fn leaves_app_launches_alone() {
        assert_eq!(parse(&[]), Launch::Window);
        assert_eq!(parse(&args(&["--autostart"])), Launch::Window);
        assert_eq!(parse(&args(&["/home/me/plugin.lia"])), Launch::Window);
        assert_eq!(parse(&args(&["liatir://open/x"])), Launch::Window);
    }

    #[test]
    fn prints_help_without_starting() {
        for line in [&["--help"][..], &["-h"], &["help"]] {
            assert_eq!(parse(&args(line)), Launch::Usage, "{line:?}");
        }
        assert!(usage().contains("liatir run <name>"));
    }

    #[test]
    fn reads_a_run_with_inputs_in_both_flag_forms() {
        let (request, install_xvfb, json) = headless(&[
            "run", "Align samples", "--workspace", "Project A", "--input", "reads=a.fastq",
            "--input=Threshold=0.5=x", "--install-xvfb",
        ]);
        assert!(install_xvfb);
        assert!(!json);
        assert_eq!(request, HeadlessRequest::Run {
            name: "Align samples".into(),
            workspace: Some("Project A".into()),
            inputs: vec![
                HeadlessInput { name: "reads".into(), value: "a.fastq".into() },
                HeadlessInput { name: "Threshold".into(), value: "0.5=x".into() },
            ],
        });
    }

    #[test]
    fn reads_the_setup_commands() {
        assert_eq!(headless(&["models", "install", "UCE"]).0, HeadlessRequest::ModelsInstall { name: "UCE".into() });
        assert_eq!(headless(&["plugins", "import", "x.lia"]).0, HeadlessRequest::PluginsImport { file: "x.lia".into() });
        assert_eq!(
            headless(&["pipelines", "import", "p.json", "--workspace=A"]).0,
            HeadlessRequest::PipelinesImport { file: "p.json".into(), workspace: Some("A".into()) },
        );
        assert_eq!(headless(&["list"]).0, HeadlessRequest::List { workspace: None });
        assert_eq!(headless(&["help", "fastqc"]).0, HeadlessRequest::Help { name: "fastqc".into(), workspace: None });
        assert_eq!(headless(&["settings"]).0, HeadlessRequest::Settings { parallel_runs: None });
        assert_eq!(headless(&["settings", "--parallel-runs", "4"]).0, HeadlessRequest::Settings { parallel_runs: Some(4) });
        assert_eq!(headless(&["settings", "--parallel-runs=64"]).0, HeadlessRequest::Settings { parallel_runs: Some(64) });
        assert_eq!(headless(&["status"]).0, HeadlessRequest::Status);
    }

    #[test]
    fn refuses_a_parallel_runs_outside_its_range() {
        for value in ["0", "65", "two", "-1", "1.5"] {
            assert!(
                error(&["settings", "--parallel-runs", value]).contains("must be a whole number from 1 to 64"),
                "{value}",
            );
        }
        assert!(error(&["settings", "--parallel-runs", "2", "--parallel-runs", "3"]).contains("given twice"));
        assert!(error(&["run", "x", "--parallel-runs", "2"]).contains("does not accept `--parallel-runs`"));
    }

    #[test]
    fn the_largest_parallel_runs_is_the_shared_contract_s() {
        let contract = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../packages/liatir-core/src/headless.ts"))
            .expect("packages/liatir-core/src/headless.ts");
        assert!(contract.contains(&format!("export const LIATIR_PARALLEL_RUNS_MAX = {MAX_PARALLEL_RUNS};")));
    }

    #[test]
    fn reads_the_background_liatir_launch() {
        assert_eq!(
            parse(&args(&[HOST_FLAG, "0123abcd", "/home/me/.local/share/app.liatir.app/liatir.sock"])),
            Launch::Host {
                fingerprint: "0123abcd".into(),
                socket: PathBuf::from("/home/me/.local/share/app.liatir.app/liatir.sock"),
            },
        );
        // Anything else that starts with the flag is the app, as any unknown argument is.
        assert_eq!(parse(&args(&[HOST_FLAG])), Launch::Window);
    }

    #[test]
    fn reads_what_the_app_runs_on_a_server() {
        assert_eq!(parse(&args(&[REMOTE_FLAG, "status", "x", "0"])), Launch::Remote(args(&["status", "x", "0"])));
    }

    #[test]
    fn refuses_a_wrong_command_line() {
        assert!(error(&["run"]).contains("needs <name>"));
        assert!(error(&["run", "a", "b"]).contains("does not take `b`"));
        assert!(error(&["run", "a", "--input", "reads"]).contains("<name>=<value>"));
        assert!(error(&["run", "a", "--input"]).contains("needs a value"));
        assert!(error(&["run", "a", "--verbose"]).contains("does not accept `--verbose`"));
        assert!(error(&["models", "install", "x", "--workspace", "A"]).contains("does not accept `--workspace`"));
        assert!(error(&["models", "list"]).contains("Did you mean liatir models install?"));
        assert!(error(&["list", "--workspace", "A", "--workspace", "B"]).contains("given twice"));
        assert!(error(&["run", "a", "--install-xvfb=yes"]).contains("takes no value"));
        assert!(error(&["list", "--json=true"]).contains("`--json` takes no value"));
        assert!(error(&["status", "fastqc"]).contains("does not take `fastqc`"));
        // It starts nothing, so it never needs Xvfb.
        assert!(error(&["status", "--install-xvfb"]).contains("does not accept `--install-xvfb`"));
    }

    #[test]
    fn every_command_takes_json_and_refuses_as_json_when_asked() {
        for spec in COMMANDS {
            let mut line: Vec<&str> = spec.words.to_vec();
            if spec.argument.is_some() {
                line.push("x");
            }
            line.push("--json");
            assert!(headless(&line).2, "{line:?}");
        }
        assert_eq!(
            parse(&args(&["run", "x", "--bogus", "--json"])),
            Launch::Refused { message: "`liatir run` does not accept `--bogus`.".into(), json: true },
        );
        assert!(matches!(parse(&args(&["run", "x", "--bogus"])), Launch::Refused { json: false, .. }));
    }

    #[test]
    fn serializes_as_the_shared_contract() {
        let command = HeadlessCommand {
            request: HeadlessRequest::ModelsInstall { name: "uce".into() },
            cwd: "/srv".into(),
            json: true,
        };
        assert_eq!(
            serde_json::to_value(command).unwrap(),
            serde_json::json!({ "command": "models-install", "name": "uce", "cwd": "/srv", "json": true }),
        );
        let settings = HeadlessCommand {
            request: HeadlessRequest::Settings { parallel_runs: Some(4) },
            cwd: "/srv".into(),
            json: false,
        };
        assert_eq!(
            serde_json::to_value(settings).unwrap(),
            serde_json::json!({ "command": "settings", "parallelRuns": 4, "cwd": "/srv", "json": false }),
        );
        let status = HeadlessCommand { request: HeadlessRequest::Status, cwd: "/srv".into(), json: true };
        assert_eq!(
            serde_json::to_value(status).unwrap(),
            serde_json::json!({ "command": "status", "cwd": "/srv", "json": true }),
        );
        let remote = HeadlessCommand { request: HeadlessRequest::RemoteCheck { job: "/job.json".into() }, cwd: "/srv".into(), json: false };
        assert_eq!(
            serde_json::to_value(remote).unwrap(),
            serde_json::json!({ "command": "remote-check", "job": "/job.json", "cwd": "/srv", "json": false }),
        );
    }

    /// The public reference documents every command and every flag it accepts, in that command's
    /// own section, so the commands and their documentation cannot drift apart.
    #[test]
    fn every_command_and_flag_is_documented() {
        let page = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/../docs/command-line/commands.md"))
            .expect("docs/command-line/commands.md");
        for spec in COMMANDS {
            let heading = format!("## `liatir {}`", spec.words.join(" "));
            let start = page.find(&heading).unwrap_or_else(|| panic!("no section {heading}"));
            let section = &page[start + heading.len()..];
            let section = &section[..section.find("\n## ").unwrap_or(section.len())];
            for flag in spec.flags {
                let name = flag.split(' ').next().unwrap();
                assert!(section.contains(name), "{heading} does not document {name}");
            }
        }
    }
}
