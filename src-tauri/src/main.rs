#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod bridge;
mod liatir;
mod helpers;

use bridge::*;
use liatir::bridge;
use tauri::{WindowEvent, Emitter, DragDropEvent, Manager, RunEvent, WebviewWindowBuilder, WebviewUrl};
use crate::bridge::dragdrop;

// Global Shortcut plugin
use tauri_plugin_global_shortcut as gsc;
use crate::gsc::Builder;
use crate::gsc::ShortcutState;
use helpers::states::*;

// Deep-link + single-instance
use tauri_plugin_deep_link::DeepLinkExt;

use tauri_plugin_shell;

use tauri_plugin_prevent_default::{
  Builder as PD, Flags, KeyboardShortcut,
  ModifierKey::{CtrlKey, ShiftKey, AltKey, MetaKey}
};

use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};

const OPEN_EXTERNAL_SCRIPT: &str = r#"(function() {
    var _nativeOpen = window.open.bind(window);
    window.open = function(url, target, features) {
        if (url) {
            try { window.__TAURI_INTERNALS__.invoke('plugin:shell|open', { path: String(url) }); } catch(e) {}
            return null;
        }
        return _nativeOpen(url, target, features);
    };
    document.addEventListener('click', function(e) {
        var a = e.target && e.target.closest && e.target.closest('a[target="_blank"]');
        if (a && a.href && (a.href.startsWith('http://') || a.href.startsWith('https://'))) {
            e.preventDefault();
            e.stopPropagation();
            try { window.__TAURI_INTERNALS__.invoke('plugin:shell|open', { path: a.href }); } catch(e) {}
        }
    }, true);
})();"#;

/// Reads the command line. A `liatir` command runs and exits here, as do help and a mistake. Returns
/// what the background Liatir is given when this process is one (`Launch::Host`), `None` for the app.
fn command_line(identifier: &str) -> Option<(String, std::path::PathBuf)> {
  use bridge::headless::{parse, print, print_failure, usage, Launch, EXIT_ENVIRONMENT, EXIT_USAGE};
  let args: Vec<String> = std::env::args_os().skip(1).map(|arg| arg.to_string_lossy().into_owned()).collect();
  match parse(&args) {
    Launch::Window => None,
    Launch::Usage => {
      print(&usage(), false);
      std::process::exit(0);
    }
    Launch::Refused { message, json } => {
      print_failure(&message, EXIT_USAGE, json);
      print("Run `liatir --help` for the commands.\n", true);
      std::process::exit(EXIT_USAGE);
    }
    Launch::Headless { request, install_xvfb, json } => {
      #[cfg(target_os = "linux")]
      {
        let Some(data_dir) = helpers::command_host::linux_data_dir(identifier) else {
          print_failure("cannot find Liatir's data folder: HOME is not set.", EXIT_ENVIRONMENT, json);
          std::process::exit(EXIT_ENVIRONMENT);
        };
        std::process::exit(helpers::command_client::run(request, install_xvfb, json, &data_dir));
      }
      #[cfg(not(target_os = "linux"))]
      {
        let _ = (request, install_xvfb, identifier);
        print_failure("the command line runs on Linux only. Here, use the Liatir app.", EXIT_ENVIRONMENT, json);
        std::process::exit(EXIT_ENVIRONMENT);
      }
    }
    Launch::Remote(args) => {
      #[cfg(target_os = "linux")]
      if let Some(data_dir) = helpers::command_host::linux_data_dir(identifier) {
        std::process::exit(helpers::remote_server::serve(&args, &data_dir));
      }
      let _ = args;
      print_failure("pipelines run on Linux servers only.", EXIT_ENVIRONMENT, false);
      std::process::exit(EXIT_ENVIRONMENT);
    }
    Launch::Host { fingerprint, socket } => {
      // Only a command starts a background Liatir, and commands run on Linux only.
      if cfg!(not(target_os = "linux")) {
        std::process::exit(EXIT_ENVIRONMENT);
      }
      #[cfg(target_os = "linux")]
      {
        use helpers::command_host::{report, Started};
        // Standard output is the pipe the command reads this process's one report from; anything
        // else written there would corrupt it.
        if let Err(error) = bridge::headless::reserve_stdout() {
          report(&Started::Failed { status: EXIT_ENVIRONMENT, error: format!("cannot set up standard output: {error}") });
          std::process::exit(EXIT_ENVIRONMENT);
        }
        if let Err(error) = helpers::xvfb::start_display() {
          report(&Started::Failed { status: EXIT_ENVIRONMENT, error });
          std::process::exit(EXIT_ENVIRONMENT);
        }
      }
      Some((fingerprint, socket))
    }
  }
}

/// Xlib aborts a process whose threads share a connection to the X server unless it was told so before
/// anything else reached that server. Without it the app aborted at random under X11, as it did under
/// Xvfb on GitHub on 2026-12-09 ("[xcb] Unknown sequence number while awaiting reply").
#[cfg(target_os = "linux")]
fn allow_x11_threads() {
  #[link(name = "X11")]
  extern "C" {
    fn XInitThreads() -> std::os::raw::c_int;
  }
  // SAFETY: the first thing the process does, as Xlib requires.
  unsafe { XInitThreads() };
}

fn main() {
  #[cfg(target_os = "linux")]
  allow_x11_threads();
  // Started by `ssh` to ask for the password of a server the app is adding.
  bridge::remote::answer_askpass();
  let context = tauri::generate_context!();
  // First, while this is the only thread: providing a display sets environment variables.
  let host_launch = command_line(&context.config().identifier);
  let headless = host_launch.is_some();

  // let prevent = PD::new()
  //   .with_flags(Flags::CONTEXT_MENU | Flags::DEV_TOOLS)
  //   .shortcut(KeyboardShortcut::new("F12"))
  //   .shortcut(KeyboardShortcut::with_modifiers("I", &[CtrlKey, ShiftKey]))
  //   .shortcut(KeyboardShortcut::with_modifiers("I", &[MetaKey, AltKey]))
  //   .build();

  let mut builder = tauri::Builder::default();

  builder = builder.manage(bridge::jobs::JobRegistry::new());
  builder = builder.manage(bridge::app_updates::AppUpdateState::new());
  builder = builder.manage(bridge::managed_bins::DownloadRegistry::new());
  builder = builder.manage(bridge::plugin_dev::PluginDevRegistry::new());
  builder = builder.manage(bridge::mcp::McpRuntimeState::new());
  builder = builder.manage(bridge::open_files::OpenedFiles::default());
  builder = builder.manage(bridge::headless::HeadlessState::default());

  builder = builder.manage(CloseGuard {
    closing: AtomicBool::new(false),
    pending: AtomicBool::new(false),
  });

  builder = builder.manage(LatestWindowLabel {
    label: Mutex::new("main".to_string()),
  });

  // --- 0) Single-instance first, important for deep links ---
  // Test binaries run with isolated HOME paths but the same bundle identifier.
  // Disabling single-instance in test mode prevents WebDriver runs from closing
  // immediately when a normal Liatir app is already open.
  // The background Liatir must not hand itself to an open app and quit: the instance lock in setup
  // keeps it from running beside the app.
  if !headless && std::env::var("LIATIR_TEST_MODE").ok().as_deref() != Some("1") {
    // A `.lia` opened while Liatir runs starts a second process, which forwards its arguments here.
    builder = builder.plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
      let files = bridge::open_files::lia_files_in_args(argv, std::path::Path::new(&cwd));
      bridge::open_files::queue_lia_files(app, files);
    }));
  }

  // --- 1) Liatir bridge plugin and native plugins ---
  builder = builder
    .plugin(bridge())
    // .plugin(prevent)
    .plugin(tauri_plugin_notification::init())
    .plugin(tauri_plugin_clipboard_manager::init())
    .plugin(tauri_plugin_dialog::init())
    .plugin(tauri_plugin_shell::init())
    .plugin(bridge::autostart::init_plugin());

  // Microsoft Store builds compile the updater out: the Store owns updates there.
  #[cfg(feature = "tauri-plugin-updater")]
  {
    builder = builder.plugin(tauri_plugin_updater::Builder::new().build());
  }

  #[cfg(feature = "wdio")]
  {
    builder = builder
      .plugin(tauri_plugin_wdio::init())
      .plugin(tauri_plugin_wdio_webdriver::init());
  }

  // --- 2) Deep Link plugin ---
  builder = builder.plugin(tauri_plugin_deep_link::init());

  // --- 3) Setup: autostart, env state, logs, shortcuts and deeplinks ---
  builder = builder.setup(move |app| {
    // One Liatir at a time uses its data: the background Liatir and the open app would rewrite the
    // same workspace files. Taken before anything starts, so the loser touches nothing.
    {
      use bridge::headless::{lock_instance, LockError, EXIT_ENVIRONMENT};
      match lock_instance(&app.path().app_data_dir()?) {
        Ok(lock) => {
          app.manage(lock);
        }
        Err(LockError::Busy) if headless => {
          // The command that started this one finds out whether it is the app or another
          // background Liatir starting or ending.
          #[cfg(target_os = "linux")]
          helpers::command_host::report(&helpers::command_host::Started::Busy);
          std::process::exit(EXIT_ENVIRONMENT);
        }
        Err(LockError::Busy) => {
          use tauri_plugin_dialog::DialogExt;
          let handle = app.handle().clone();
          app.dialog()
            .message("A liatir command is using Liatir's data on this computer. Open Liatir again when it finishes.")
            .title("Liatir")
            .show(move |_| handle.exit(0));
          return Ok(());
        }
        // A lock that cannot be created must not stop the app from opening.
        Err(LockError::Unavailable(error)) => eprintln!("[instance-lock] {error}"),
      }
    }

    // The background Liatir listens for commands before its window loads; they wait in Rust until
    // the frontend takes them.
    #[cfg(target_os = "linux")]
    if let Some((fingerprint, socket)) = host_launch.clone() {
      use helpers::command_host::{log_path, report, serve, write_output_to, Started};
      if let Some(dir) = socket.parent() {
        // Without a log the background Liatir still runs; what it would have written is lost.
        let _ = std::fs::create_dir_all(dir).and_then(|_| write_output_to(&log_path(dir)));
      }
      match serve(app.handle(), fingerprint, socket.clone()) {
        Ok(host) => {
          app.state::<bridge::headless::HeadlessState>().serve(host);
          report(&Started::Ready);
        }
        Err(error) => {
          report(&Started::Failed {
            status: bridge::headless::EXIT_ENVIRONMENT,
            error: format!("cannot listen for commands at {}: {error}", socket.display()),
          });
          std::process::exit(bridge::headless::EXIT_ENVIRONMENT);
        }
      }
    }

    // Create main window programmatically to support initialization_script.
    {
      let url = if env!("MAIN_WINDOW_URL").is_empty() {
        WebviewUrl::App("/".into())
      } else {
        WebviewUrl::External(env!("MAIN_WINDOW_URL").parse().expect("invalid MAIN_WINDOW_URL"))
      };
      WebviewWindowBuilder::new(app, "main", url)
        .title(env!("MAIN_WINDOW_TITLE"))
        .visible(!headless && env!("MAIN_WINDOW_VISIBLE").parse::<bool>().unwrap_or(false))
        .inner_size(
          env!("MAIN_WINDOW_WIDTH").parse::<f64>().unwrap_or(1200.0),
          env!("MAIN_WINDOW_HEIGHT").parse::<f64>().unwrap_or(800.0),
        )
        .resizable(env!("MAIN_WINDOW_RESIZABLE").parse::<bool>().unwrap_or(true))
        .initialization_script(OPEN_EXTERNAL_SCRIPT)
        .build()?;
    }

    // A headless command keeps its window hidden, and its arguments are not files to open.
    if !headless {
      // Run autostart bootstrap first so this setup owns the timing. It shows the window.
      bridge::autostart::run_from_setup(app)?;

      // Windows and Linux pass a double-clicked `.lia` as a launch argument. `args()` would panic on
      // a file name that is not valid Unicode; a lossy name fails its import visibly instead.
      let args = std::env::args_os().skip(1).map(|arg| arg.to_string_lossy().into_owned());
      let opened = bridge::open_files::lia_files_in_args(args, &bridge::open_files::launch_dir());
      bridge::open_files::queue_lia_files(app.handle(), opened);
    }

    // Install built-in WASM plugins from bundled resources (fastqc, …)
    bridge::plugins::ensure_builtin_modules(&app.handle());

    // Unpack the bundled Native Tools environment off the startup path, so the
    // first samtools run does not pay for it. Nothing waits on this; a tool
    // spawned before it finishes unpacks it itself.
    bridge::native_tools::prepare_in_background(&app.handle());

    // Start local IPC server for Node.js adapter (liatir-cli dev mode, .liatir scripts)
    let ipc_handle = app.handle().clone();
    tauri::async_runtime::spawn(async move {
        if let Err(e) = bridge::ipc_server::start(ipc_handle).await {
            eprintln!("[ipc_server] failed to start: {e}");
        }
    });

    // MCP has its own narrow token and endpoint; it never enters the broad
    // plugin IPC dispatcher above. A headless command has no window to approve MCP runs in.
    if !headless {
      let mcp_handle = app.handle().clone();
      tauri::async_runtime::spawn(async move {
          if let Err(e) = bridge::mcp::start(mcp_handle).await {
              eprintln!("[mcp] failed to start: {e}");
          }
      });
    }

    // Native menu
    // crate::bridge::menu::init_menu(app)?;

    // Initialize persistent env store.
    let env_state = crate::bridge::global_vars::EnvState::init(&app.handle())
      .expect("Failed to init EnvState for global_vars module");
    app.manage(env_state);

    let version = app.package_info().version.to_string();

    start_heartbeat(app.handle().clone());

    // Panic hook.
    install_panic_hook(app.handle().clone(), version);

    // Run logs retention on boot.
    let _ = lia_logs_run_retention(app.handle().clone());

    // Global Shortcut.
    app.handle().plugin(
      gsc::Builder::new().build(),
    )?;

    // Links open the window, which a headless command does not have.
    if headless {
      return Ok(());
    }

    // Runtime registration only in dev on Win/Linux.
    #[cfg(any(target_os = "linux", all(debug_assertions, target_os = "windows")))]
    {
      // Desktop integration is useful but secondary to starting the app. Minimal Linux
      // installations may omit xdg-mime or update-desktop-database, so preserve the app
      // and report the missing integration instead of aborting the entire Tauri setup.
      if let Err(error) = app.deep_link().register_all() {
        eprintln!("[deep-link] Failed to register desktop deep links: {error}");
      }
    }

    // Startup deep link URLs.
    let start_urls = app.deep_link().get_current()?;
    if let Some(urls) = start_urls {
      if let Some(u) = urls.first() {
        crate::bridge::deeplink::emit_parsed_deeplink(&app.handle(), u.as_str());
      }
    }

    // Runtime deep link URLs when the app is already open.
    let handle = app.handle().clone();
    app.deep_link().on_open_url(move |e| {
      if let Some(u) = e.urls().first() {
        crate::bridge::deeplink::emit_parsed_deeplink(&handle, u.as_str());
      }
    });

    Ok(())
  });

  // --- 4) Window events + invoke handler ---
  builder
    .on_window_event(|window, event| {
      match event {
        WindowEvent::Focused(true) => {
          let _ = window.emit("window:focus", ());
          let window_label = window.label().to_string();

          let state = window.app_handle().state::<LatestWindowLabel>();
          state.set(window_label);
        }

        WindowEvent::Focused(false) => {
          let _ = window.emit("window:blur", ());
        }

        WindowEvent::CloseRequested { api, .. } => {
          if window.label().starts_with("plugin-dev-") {
            bridge::plugin_dev::cleanup_dev_session_for_window(window.app_handle(), window.label());
            return;
          }

          if window.label() != "main" {
            return;
          }

          let app = window.app_handle();
          let guard = app.state::<CloseGuard>();

          if guard.closing.load(Ordering::SeqCst) {
            return;
          }

          api.prevent_close();

          // Always re-emit on every close request. The frontend deduplicates
          // concurrent prompts on its side, so re-emitting is harmless — but it
          // makes the flow recoverable: if the first event was missed (listener
          // registered late, transient error), clicking the X again re-triggers
          // it instead of leaving the window permanently un-closable.
          guard.pending.store(true, Ordering::SeqCst);
          let _ = window.show();
          let _ = window.unminimize();
          let _ = window.set_focus();
          let _ = window.emit("window:close-requested", Some(serde_json::json!({
            "label": window.label().to_string()
          })));
        }

        WindowEvent::Resized(size) => {
          let _ = window.emit("window:resized", Some(serde_json::json!({
            "width": size.width,
            "height": size.height
          })));
        }

        WindowEvent::DragDrop(e) => {
          match e {
            DragDropEvent::Enter { paths, position } => {
              dragdrop::emit_enter(window, &paths, position.x, position.y);
            }

            DragDropEvent::Over { position } => {
              dragdrop::emit_over(window, position.x, position.y);
            }

            DragDropEvent::Drop { paths, position } => {
              dragdrop::emit_drop(window, &paths, position.x, position.y);
            }

            DragDropEvent::Leave => {
              dragdrop::emit_cancel(window);
            }

            _ => {}
          }
        }

        _ => {}
      }
    })
    .invoke_handler(tauri::generate_handler![
      // notifications
      lia_notification_state,
      lia_request_permission,
      lia_notify,

      // clipboard
      lia_clipboard_write,
      lia_clipboard_read,

      // files
      lia_file_open,
      lia_file_save,
      lia_file_open_with_bytes,
      lia_file_identity,
      lia_file_read_base64,
      lia_file_read_range,
      lia_native_tools_environment,
      lia_external_workflow_runtime_info,
      lia_external_workflow_prepare_run,
      lia_external_workflow_spawn_nextflow,
      lia_external_workflow_collect_outputs,

      // app
      lia_app_info,
      lia_app_exit,
      lia_app_update_check,
      lia_app_update_install,
      lia_app_restart,

      // global_vars
      lia_global_vars_get,
      lia_global_vars_set,
      lia_global_vars_remove,
      lia_global_vars_list,

      // window
      lia_win_minimize,
      lia_win_maximize,
      lia_win_fullscreen,
      lia_win_open,
      lia_win_close,
      lia_win_continue_close,
      lia_win_cancel_close,
      lia_win_get_info,
      lia_visual_capture_region,

      // events
      lia_event_emit,
      lia_event_emit_to,
      lia_event_emit_to_current_window,

      // fs
      lia_fs_list_dir,
      lia_fs_mkdir,
      lia_fs_rm,
      lia_fs_stat,
      lia_fs_write_text,
      lia_fs_read_text,
      lia_fs_write_bytes,
      lia_fs_read_bytes,
      lia_fs_exists,
      lia_fs_move,
      lia_fs_copy,
      lia_fs_clear_cache,
      lia_fs_clear_data,
      lia_fs_paths,
      lia_fs_reveal,

      // fs trash
      lia_fs_trash_list_dir,
      lia_fs_trash_stat,
      lia_fs_trash_exists,
      lia_fs_trash_read_text,
      lia_fs_trash_read_bytes,
      lia_fs_data_recover_trash,
      lia_fs_data_clear_trash,

      // fs diagnostics
      lia_fs_diagnostics_list_dir,
      lia_fs_diagnostics_read_bytes,
      lia_fs_diagnostics_stat,
      lia_fs_diagnostics_read_text,
      lia_fs_diagnostics_rm,
      lia_fs_diagnostics_clear,
      lia_fs_diagnostics_exists,

      // menu
      lia_menu_set_enabled,
      lia_menu_set_checked,
      lia_init_menu_from_json,
      lia_init_menu_from_file,
      lia_init_menu_for_window_from_json,

      // diagnostics
      lia_logs_get_privacy,
      lia_logs_set_privacy,
      lia_logs_run_retention,
      lia_logs_list_files,
      lia_logs_read_file,
      lia_logs_record_js_error,
      lia_logs_record_native_error,
      lia_logs_record_error,
      lia_logs_new_record,
      lia_logs_export_zip,

      // network
      lia_network_get_status,
      lia_network_ping,
      lia_network_resolve,
      lia_network_bandwidth_estimate,
      lia_network_set_monitor,
      lia_network_stop_monitor,
      lia_http_request,
      lia_http_request_cancel,

      // autostart
      lia_get_autostart_mode,
      lia_set_autostart_mode,
      lia_autostart_enable,
      lia_autostart_disable,
      lia_autostart_status,

      // badge
      lia_badge_set,
      lia_badge_clear,

      // context_menu
      lia_context_menu_popup,

      // wasm tool runtime (internal; powers the fastqc bio wrapper and .lia wasm plugins)
      lia_plugin_paths,
      lia_fastqc_sample_path,
      lia_plugin_storage_clear,
      lia_plugin_call,

      // jobs
      lia_jobs_spawn,
      lia_jobs_kill,
      lia_jobs_status,
      lia_jobs_list,
      lia_jobs_clear_done,
      lia_jobs_get_output,
      lia_jobs_begin_logical,
      lia_jobs_append_logical_output,
      lia_jobs_finish_logical,

      // plugin log & progress
      lia_plugin_log,
      lia_plugin_progress,

      // deps
      lia_deps_check,
      lia_deps_check_many,

      // managed downloads and integrity helpers
      lia_managed_download,
      lia_managed_download_cancel,
      lia_managed_verify_sha256,
      lia_managed_remove,
      lia_ai_hardware_info,
      lia_runtime_box_status,
      lia_runtime_box_install,
      lia_runtime_box_rollback,
      lia_runtime_box_remove,
      lia_ai_runtime_status,
      lia_ai_runtime_box_install,
      lia_ai_runtime_box_rollback,
      lia_ai_runtime_box_remove,
      lia_runtime_component_python_spawn,
      lia_runtime_component_python_run,
      lia_ai_python_spawn,
      lia_ai_python_run,
      lia_quenta_ollama_status,
      lia_quenta_ollama_models,
      lia_quenta_ollama_bootstrap,
      lia_quenta_conversations_compare_and_swap,
      lia_quenta_ollama_chat,
      lia_quenta_ollama_chat_status,
      lia_quenta_ollama_cancel_chat,
      lia_quenta_ollama_forget_chat,
      lia_quenta_ollama_embed,
      lia_quenta_docs_sync,
      lia_snpeff_suite_status,
      lia_snpeff_suite_install,
      lia_snpeff_suite_remove,
      lia_snpeff_database_install,
      lia_snpeff_database_remove,
      lia_snpeff_annotate,
      lia_single_cell_indexes_catalog,
      lia_single_cell_indexes_installed,
      lia_single_cell_index_install,
      lia_single_cell_index_remove,
      lia_bwa_mem,
      lia_minimap2,

      // startup cleanup
      lia_startup_cleanup,
      lia_cleanup_delete_part,

      // demo files
      lia_init_demo_files,

      // .lia files opened through the operating system
      lia_open_files_take,

      // the command line (`liatir run`)
      bridge::headless::lia_headless_take,
      bridge::headless::lia_headless_print,
      bridge::headless::lia_headless_finish,

      // pipelines run on a server
      bridge::remote::lia_remote_connect,
      bridge::remote::lia_remote_call,
      bridge::remote::lia_remote_file,
      bridge::remote::lia_remote_put,
      bridge::remote::lia_remote_fetch,

      // .lia plugins
      lia_liatir_read_manifest,
      lia_liatir_runtime_status,
      lia_liatir_runtime_prepare,
      lia_liatir_native_trust,
      lia_liatir_python_runtime_status,
      lia_liatir_python_runtime_prepare,
      lia_liatir_run,
      lia_script_run,
      lia_plugin_dev_update_session,
      lia_plugin_dev_set_error,
      lia_plugin_dev_get_session,
      lia_plugin_dev_list_jobs,
      lia_plugin_dev_open_session,
      lia_plugin_dev_run,
      lia_plugin_dev_end_session,
      lia_plugin_save_output,
      lia_plugin_delete_output,

      // isolated app-managed storage
      lia_app_path,
      lia_app_exists,
      lia_app_read_text,
      lia_app_write_text,
      lia_app_mkdir,
      lia_app_remove,
      lia_app_migrate,

      // controlled local MCP administration (never exposed to plugin IPC)
      lia_mcp_status,
      lia_mcp_set_enabled,
      lia_mcp_rotate_token,
      lia_mcp_allow_pipeline,
      lia_mcp_revoke_pipeline,
      lia_mcp_set_read_results,
      lia_mcp_allow_data_file,
      lia_mcp_revoke_data_file,
      lia_mcp_set_data_files_allowed,
      lia_mcp_set_data_folder_allowed,
      lia_mcp_revoke_all_data_access,
      lia_mcp_pending_requests,
      lia_mcp_requests,
      lia_mcp_resolve_authorization,
      lia_mcp_mark_started,
      lia_mcp_finish_run,
      lia_mcp_audit_records,

      // file utilities
      lia_file_size,
      lia_read_file_text,
      lia_write_file_path,
      lia_preview_file,

      // test commands only in dev
      #[cfg(debug_assertions)]
      lia_logs_test_record_n,
      #[cfg(debug_assertions)]
      lia_logs_test_panic,
      #[cfg(debug_assertions)]
      lia_logs_test_force_retention,
    ])
    .build(context)
    .expect("error while building tauri application")
    .run(move |app, event| {
      // macOS hands an opened `.lia` to the app as an event, at launch and while it runs.
      #[cfg(target_os = "macos")]
      if let RunEvent::Opened { urls } = &event {
        let files = bridge::open_files::lia_files_in_args(urls.iter().map(|url| url.as_str()), std::path::Path::new("/"));
        bridge::open_files::queue_lia_files(app, files);
      }

      if let RunEvent::ExitRequested { api, .. } = event {
        // The background Liatir ends only once its last command has finished, and exits directly.
        // Any other end, such as its web process dying and taking the window with it, closes the
        // commands' connections, and each reports that Liatir stopped before it finished.
        if headless {
          eprintln!("[command-host] Liatir stopped before its commands finished.");
          std::process::exit(1);
        }
        let guard = app.state::<CloseGuard>();
        let Some(window) = app.get_webview_window("main") else {
          return;
        };
        if guard.closing.load(Ordering::SeqCst) {
          return;
        }

        api.prevent_exit();
        // See the CloseRequested handler: always re-emit so a missed event can
        // recover on the next quit attempt instead of trapping the app open.
        guard.pending.store(true, Ordering::SeqCst);
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        let _ = window.emit("window:close-requested", Some(serde_json::json!({
          "label": window.label().to_string()
        })));
      }
    });
}
