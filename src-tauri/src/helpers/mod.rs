//! Internal helpers shared across the backend, as opposed to `bridge`, which holds the
//! capabilities exposed to the frontend.

// A `liatir` command: hands its work to the background Liatir and prints what it reports. Linux only,
// like the command line.
#[cfg(target_os = "linux")]
pub mod command_client;
// The background Liatir that runs the `liatir` commands of one Linux user. Compiled everywhere, as
// the bridge commands the frontend calls name it; only Linux serves commands.
#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
pub mod command_host;
// The server's half of a pipeline the app runs on a server. Linux only, like the command line.
#[cfg(target_os = "linux")]
pub mod remote_server;
// Currently empty: declared as the home for shared constants, but nothing lives here yet.
pub mod constants;
// Turns the declarative menu/tray configuration into Tauri menu objects.
pub mod menu_builder;
// Process-wide state registered with Tauri and reachable from commands via `app.state()`.
pub mod states;
// The single WSL2 crossing: distribution validation, command shape, path mapping.
// Compiled on every platform so its tests run on every platform, which is the
// only way the Windows command construction is checked on a macOS or Linux
// machine; off Windows nothing outside those tests calls into it.
#[cfg_attr(not(target_os = "windows"), allow(dead_code))]
pub mod wsl;
// The virtual display a headless `liatir run` starts on a Linux machine without one. Compiled
// everywhere for the same reason as `wsl`; only Linux calls it.
#[cfg_attr(not(target_os = "linux"), allow(dead_code))]
pub mod xvfb;

