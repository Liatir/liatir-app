//! A display for a headless Liatir on a Linux machine that has none, such as a server.
//!
//! The app is a window even when nobody looks at it, so it needs an X display. When there is none,
//! it starts Xvfb, a virtual one, and offers to install it when it is missing. The rules come from
//! `.context/decisions/headless-cli-linux-only.md`: ask on a terminal, install without asking only
//! with `--install-xvfb`, and never wait for an answer no one can give.
//!
//! The two halves run in different processes: the command, which has the terminal to ask on,
//! installs Xvfb ([`ensure_installed`]); the background Liatir it starts runs it ([`start_display`]).

use std::io::{BufRead, BufReader, IsTerminal, Write};
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};

/// How one package manager installs Xvfb.
struct Installer {
    program: &'static str,
    /// Run first, its failure ignored: a fresh Debian or Ubuntu container has no package lists.
    refresh: Option<&'static [&'static str]>,
    install: &'static [&'static str],
}

const INSTALLERS: &[Installer] = &[
    Installer { program: "apt-get", refresh: Some(&["update"]), install: &["install", "-y", "xvfb"] },
    Installer { program: "dnf", refresh: None, install: &["install", "-y", "xorg-x11-server-Xvfb"] },
    Installer { program: "yum", refresh: None, install: &["install", "-y", "xorg-x11-server-Xvfb"] },
    Installer {
        program: "zypper",
        refresh: None,
        install: &["--non-interactive", "install", "xorg-x11-server-Xvfb"],
    },
    Installer { program: "pacman", refresh: None, install: &["-S", "--noconfirm", "xorg-server-xvfb"] },
];

fn has_display() -> bool {
    ["DISPLAY", "WAYLAND_DISPLAY"]
        .iter()
        .any(|name| std::env::var_os(name).is_some_and(|value| !value.is_empty()))
}

/// With no display, makes sure Xvfb is installed, installing it when allowed. The error is the
/// message for the terminal.
pub fn ensure_installed(install_xvfb: bool) -> Result<(), String> {
    if has_display() || find_program("Xvfb").is_some() {
        return Ok(());
    }
    install(install_xvfb)?;
    find_program("Xvfb").map(|_| ()).ok_or_else(|| "Xvfb was installed but cannot be found on PATH.".into())
}

/// Leaves an existing display alone. Otherwise starts Xvfb, which [`ensure_installed`] provided, and
/// points this process at it. The error is the message for the terminal.
///
/// Call it before any thread starts: it sets environment variables.
pub fn start_display() -> Result<(), String> {
    if has_display() {
        return Ok(());
    }
    let xvfb = find_program("Xvfb").ok_or("Liatir needs a display, and Xvfb, which provides one, is not installed.")?;
    std::env::set_var("DISPLAY", format!(":{}", start(&xvfb)?));
    for (name, value) in XVFB_ENVIRONMENT {
        if std::env::var_os(name).is_none() {
            std::env::set_var(name, value);
        }
    }
    // With no session bus, as under cron, GLib starts one for this display on every run, which
    // outlived the run while Xvfb ran with `-terminate` (see `start`). Nothing a command does talks
    // to other programs over D-Bus; an address that cannot be reached makes GLib start none.
    if !session_bus_reachable() {
        std::env::set_var("DBUS_SESSION_BUS_ADDRESS", "disabled:");
    }
    Ok(())
}

/// Set for the Xvfb display Liatir starts, unless the operator set them.
const XVFB_ENVIRONMENT: &[(&str, &str)] = &[
    // Xvfb has no GPU device. WebKitGTK's accelerated paths then degrade quietly until the machine
    // is under real load, and the web process dies; `headlessWebKitEnvironment` in the end-to-end
    // support explains the release run this cost.
    ("WEBKIT_DISABLE_COMPOSITING_MODE", "1"),
    ("WEBKIT_DISABLE_DMABUF_RENDERER", "1"),
    // For the same reason Mesa renders in software, and says nothing about the hardware it lacks:
    // otherwise its warnings fill the command's terminal.
    ("LIBGL_ALWAYS_SOFTWARE", "1"),
    ("EGL_LOG_LEVEL", "fatal"),
    // The accessibility bridge serves screen readers, and nobody reads a hidden window on a
    // virtual display; it only adds warnings.
    ("NO_AT_BRIDGE", "1"),
];

/// Whether GLib finds a session bus without starting one: the address it is given, or the
/// per-user bus systemd provides.
fn session_bus_reachable() -> bool {
    std::env::var_os("DBUS_SESSION_BUS_ADDRESS").is_some_and(|address| !address.is_empty())
        || std::env::var_os("XDG_RUNTIME_DIR").is_some_and(|dir| Path::new(&dir).join("bus").exists())
}

fn install(allowed: bool) -> Result<(), String> {
    let installer = INSTALLERS.iter().find(|installer| find_program(installer.program).is_some());
    let as_root = is_root();
    let manual = match installer {
        Some(installer) => format!("install it with `{}`", command_line(installer, as_root)),
        None => "install it with your system's package manager".to_string(),
    };
    let missing = "Liatir needs a display, and this machine has none. It can use Xvfb, a virtual \
                   display, but Xvfb is not installed.";
    if !allowed {
        if !std::io::stdin().is_terminal() {
            return Err(format!(
                "{missing}\nRun the command again with --install-xvfb to install it, or {manual}.",
            ));
        }
        eprint!("{missing}\nInstall Xvfb? [Y/n] ");
        let _ = std::io::stderr().flush();
        let mut answer = String::new();
        std::io::stdin().read_line(&mut answer).map_err(|e| e.to_string())?;
        if !matches!(answer.trim().to_lowercase().as_str(), "" | "y" | "yes") {
            return Err(format!("Xvfb is needed to run Liatir without a display. {}.", capitalize(&manual)));
        }
    }
    let Some(installer) = installer else {
        return Err("No supported package manager was found. Install Xvfb, then run the command again.".into());
    };
    if !as_root && find_program("sudo").is_none() {
        return Err(format!(
            "Installing Xvfb needs administrator rights, and sudo is not available. {}.",
            capitalize(&manual),
        ));
    }
    if let Some(refresh) = installer.refresh {
        let _ = privileged(installer.program, refresh, as_root).status();
    }
    let status = privileged(installer.program, installer.install, as_root)
        .status()
        .map_err(|e| format!("Could not run {}: {e}", installer.program))?;
    if !status.success() {
        return Err(format!("Installing Xvfb failed. {}.", capitalize(&manual)));
    }
    Ok(())
}

/// The package manager, through sudo unless this already is the administrator. sudo asks for the
/// password on the terminal itself.
fn privileged(program: &str, args: &[&str], as_root: bool) -> Command {
    let mut command = if as_root { Command::new(program) } else { Command::new("sudo") };
    if !as_root {
        command.arg(program);
    }
    command.args(args);
    command
}

fn command_line(installer: &Installer, as_root: bool) -> String {
    let sudo = if as_root { "" } else { "sudo " };
    format!("{sudo}{} {}", installer.program, installer.install.join(" "))
}

fn capitalize(text: &str) -> String {
    let mut chars = text.chars();
    chars.next().map(|first| first.to_uppercase().chain(chars).collect()).unwrap_or_default()
}

/// Starts Xvfb on the first free display and returns its number. Xvfb lives exactly as long as
/// Liatir: the kernel stops it when the thread that started it ends, the main thread, however the
/// process ends, Ctrl+C and crashes included.
///
/// Not `-terminate`, which ends Xvfb when its last client disconnects. Any program that connects
/// for a moment before Liatir does ends it first: at boot, WSL2 does, on display 0, so the first
/// command failed to open its display every time. And a client that lingers keeps it open forever.
fn start(xvfb: &Path) -> Result<u32, String> {
    let mut command = Command::new(xvfb);
    command
        .args(["-displayfd", "1", "-screen", "0", "1280x1024x24", "-nolisten", "tcp"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        // Xvfb is talkative about fonts and extensions, none of which concerns the command.
        .stderr(Stdio::null());
    // SAFETY: `prctl` is async-signal-safe, which is all that may run between fork and exec.
    #[cfg(target_os = "linux")]
    unsafe {
        use std::os::unix::process::CommandExt;
        command.pre_exec(|| match libc::prctl(libc::PR_SET_PDEATHSIG, libc::SIGTERM) {
            -1 => Err(std::io::Error::last_os_error()),
            _ => Ok(()),
        });
    }
    let mut child = command.spawn().map_err(|e| format!("Could not start Xvfb: {e}"))?;
    let stdout = child.stdout.take().ok_or("Xvfb has no output.")?;
    let mut line = String::new();
    let read = BufReader::new(stdout).read_line(&mut line);
    match (read, line.trim().parse::<u32>()) {
        // Xvfb writes nothing more to its output, so it can be closed here.
        (Ok(_), Ok(number)) => Ok(number),
        _ => {
            let _ = child.kill();
            let _ = child.wait();
            Err("Xvfb did not start. Run `Xvfb :99` to see why.".into())
        }
    }
}

fn find_program(name: &str) -> Option<PathBuf> {
    std::env::split_paths(&std::env::var_os("PATH")?)
        .map(|dir| dir.join(name))
        .find(|path| path.is_file())
}

#[cfg(unix)]
fn is_root() -> bool {
    use std::os::unix::fs::MetadataExt;
    std::fs::metadata("/proc/self").is_ok_and(|meta| meta.uid() == 0)
}

#[cfg(not(unix))]
fn is_root() -> bool {
    false
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn names_the_command_to_run_by_hand() {
        assert_eq!(command_line(&INSTALLERS[0], false), "sudo apt-get install -y xvfb");
        assert_eq!(command_line(&INSTALLERS[0], true), "apt-get install -y xvfb");
    }

    #[test]
    fn runs_the_package_manager_through_sudo_unless_root() {
        let command = privileged("dnf", INSTALLERS[1].install, false);
        assert_eq!(command.get_program(), "sudo");
        assert_eq!(command.get_args().collect::<Vec<_>>(), ["dnf", "install", "-y", "xorg-x11-server-Xvfb"]);
        assert_eq!(privileged("dnf", INSTALLERS[1].install, true).get_program(), "dnf");
    }
}
