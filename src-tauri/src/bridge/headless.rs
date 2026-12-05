//! `liatir run` and the other commands that use Liatir without its window.
//!
//! Only the command line is handled here. The work happens in the frontend, which owns the pipeline
//! engine (see `.context/decisions/headless-cli-linux-only.md`): Rust decides before anything starts
//! whether this launch is headless, provides a display when there is none (`helpers::xvfb`), hands the
//! frontend the parsed command, prints what it reports and exits with the status it chooses. The
//! shape of the command is `LiatirHeadlessCommand` in `packages/liatir-core/src/headless.ts`.

use fs2::FileExt;
use serde::Serialize;
use std::fs::{File, OpenOptions};
use std::io::Write;
use std::path::Path;
use std::sync::Mutex;
use tauri::{AppHandle, State};


/// Exit statuses; their meanings are `LIATIR_HEADLESS_EXIT` in `@liatir/core`.
pub const EXIT_USAGE: i32 = 2;
pub const EXIT_ENVIRONMENT: i32 = 3;

const WORKSPACE: &str = "--workspace <name>";
const INPUT: &str = "--input <name>=<value>";
const INSTALL_XVFB: &str = "--install-xvfb";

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
        flags: &[WORKSPACE, INPUT, INSTALL_XVFB],
        summary: "Run a tool, AI Tool, Plugin, Script, External Workflow or saved pipeline.",
    },
    CommandSpec {
        words: &["help"],
        argument: Some("<name>"),
        flags: &[WORKSPACE, INSTALL_XVFB],
        summary: "List the inputs `liatir run <name>` takes.",
    },
    CommandSpec {
        words: &["list"],
        argument: None,
        flags: &[WORKSPACE, INSTALL_XVFB],
        summary: "List what `liatir run` can run, and the AI Models.",
    },
    CommandSpec {
        words: &["models", "install"],
        argument: Some("<name>"),
        flags: &[INSTALL_XVFB],
        summary: "Install an AI Model.",
    },
    CommandSpec {
        words: &["plugins", "import"],
        argument: Some("<file.lia>"),
        flags: &[INSTALL_XVFB],
        summary: "Import a Plugin.",
    },
    CommandSpec {
        words: &["pipelines", "import"],
        argument: Some("<file>"),
        flags: &[WORKSPACE, INSTALL_XVFB],
        summary: "Import a pipeline exported from the Pipelines page.",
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
}

/// `LiatirHeadlessCommand` in `@liatir/core`.
#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct HeadlessCommand {
    #[serde(flatten)]
    pub request: HeadlessRequest,
    pub cwd: String,
}

/// What this launch is.
#[derive(Debug, PartialEq)]
pub enum Launch {
    /// The app as usual: no arguments, a `.lia` file, `--autostart` or a link.
    Window,
    /// Print this and exit with this status without starting anything: help, or a wrong command line.
    Print { text: String, status: i32 },
    Headless { request: HeadlessRequest, install_xvfb: bool },
}

/// Reads the launch arguments, without the program name.
pub fn parse(args: &[String]) -> Launch {
    let Some(first) = args.first() else { return Launch::Window };
    if matches!(first.as_str(), "--help" | "-h") || (first == "help" && args.len() == 1) {
        return Launch::Print { text: usage(), status: 0 };
    }
    if !COMMANDS.iter().any(|spec| spec.words[0] == first.as_str()) {
        return Launch::Window;
    }
    parse_command(args).unwrap_or_else(|message| Launch::Print {
        text: format!("liatir: {message}\nRun `liatir --help` for the commands.\n"),
        status: EXIT_USAGE,
    })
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
    let mut install_xvfb = false;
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
        if flag == "--install-xvfb" {
            if inline.is_some() {
                return Err("`--install-xvfb` takes no value.".into());
            }
            install_xvfb = true;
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
        _ => unreachable!("every command in COMMANDS has a request"),
    };
    Ok(Launch::Headless { request, install_xvfb })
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
        "\n",
        "Exit status: 0 done, 1 failed, 2 wrong command line, 3 cannot run on this machine now.\n",
        "Documentation: https://liatir.com/command-line/overview\n",
    ));
    text
}

/// The command waiting for the frontend, and whether this process is headless at all.
#[derive(Default)]
pub struct HeadlessState {
    active: bool,
    command: Mutex<Option<HeadlessCommand>>,
}

impl HeadlessState {
    pub fn new(request: HeadlessRequest) -> Self {
        let cwd = std::env::current_dir().unwrap_or_default().to_string_lossy().into_owned();
        Self { active: true, command: Mutex::new(Some(HeadlessCommand { request, cwd })) }
    }

    pub fn is_active(&self) -> bool {
        self.active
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

/// Prints a message from the headless run to the terminal.
pub fn print(text: &str, error: bool) {
    // A closed terminal must not stop the run; the Result is saved either way.
    if error {
        let mut stderr = std::io::stderr().lock();
        let _ = stderr.write_all(text.as_bytes()).and_then(|_| stderr.flush());
    } else {
        let mut stdout = std::io::stdout().lock();
        let _ = stdout.write_all(text.as_bytes()).and_then(|_| stdout.flush());
    }
}

/// Hands the frontend the command this process was started with, once. `None` for the app.
#[tauri::command]
pub fn lia_headless_take(state: State<'_, HeadlessState>) -> Option<HeadlessCommand> {
    state.command.lock().unwrap_or_else(std::sync::PoisonError::into_inner).take()
}

/// Prints one block of the command's output. Only a headless process has a terminal to print to.
#[tauri::command]
pub fn lia_headless_print(state: State<'_, HeadlessState>, text: String, error: bool) -> Result<(), String> {
    if !state.is_active() {
        return Err("Liatir is not running a command.".into());
    }
    print(&text, error);
    Ok(())
}

/// Ends a headless process with the status of its command.
#[tauri::command]
pub fn lia_headless_exit(app: AppHandle, state: State<'_, HeadlessState>, status: i32) -> Result<(), String> {
    if !state.is_active() {
        return Err("Liatir is not running a command.".into());
    }
    // Not `app.exit(status)`: Tauri (tauri-runtime-wry 2.11) ends the process with status 0
    // whatever it is given, and a command's status is how a script learns its result. This is
    // the cleanup Tauri does before exiting, then the exit with the status kept.
    app.cleanup_before_exit();
    std::process::exit(status);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(line: &[&str]) -> Vec<String> {
        line.iter().map(|arg| arg.to_string()).collect()
    }

    fn headless(line: &[&str]) -> (HeadlessRequest, bool) {
        match parse(&args(line)) {
            Launch::Headless { request, install_xvfb } => (request, install_xvfb),
            other => panic!("{line:?} parsed as {other:?}"),
        }
    }

    fn error(line: &[&str]) -> String {
        match parse(&args(line)) {
            Launch::Print { text, status: EXIT_USAGE } => text,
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
            match parse(&args(line)) {
                Launch::Print { text, status: 0 } => assert!(text.contains("liatir run <name>")),
                other => panic!("{line:?} parsed as {other:?}"),
            }
        }
    }

    #[test]
    fn reads_a_run_with_inputs_in_both_flag_forms() {
        let (request, install_xvfb) = headless(&[
            "run", "Align samples", "--workspace", "Project A", "--input", "reads=a.fastq",
            "--input=Threshold=0.5=x", "--install-xvfb",
        ]);
        assert!(install_xvfb);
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
    }

    #[test]
    fn serializes_as_the_shared_contract() {
        let command = HeadlessCommand {
            request: HeadlessRequest::ModelsInstall { name: "uce".into() },
            cwd: "/srv".into(),
        };
        assert_eq!(
            serde_json::to_value(command).unwrap(),
            serde_json::json!({ "command": "models-install", "name": "uce", "cwd": "/srv" }),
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
