//! `.lia` files the operating system hands to Liatir: a double-click, "Open with", or a path on the
//! command line.
//!
//! They can arrive before the frontend listens (at launch) or while it is busy, so they wait in a
//! queue that the main window drains: once when it starts and again on every `app:open-files`
//! notification. Draining is the only way to read the queue, so each file is imported once however
//! the two race.

use std::path::{Path, PathBuf};
use std::sync::{Mutex, PoisonError};
use tauri::{AppHandle, Emitter, Manager, State, Url};

const OPEN_FILES_EVENT: &str = "app:open-files";

#[derive(Default)]
pub struct OpenedFiles(Mutex<Vec<String>>);

/// The directory Liatir was started from, which relative paths on its command line belong to.
///
/// An AppImage runs the app from inside its own mount, in `$APPDIR/usr`, and its runtime keeps the
/// directory the person started it from in `OWD`. The process stays where it is: Tauri's AppImage
/// rewrites WebKit's `/usr` paths to `././`, so WebKit finds its helper processes only from there.
pub fn launch_dir() -> PathBuf {
    std::env::var_os("APPIMAGE")
        .and(std::env::var_os("OWD"))
        .map(PathBuf::from)
        .or_else(|| std::env::current_dir().ok())
        .unwrap_or_default()
}

/// The `.lia` files among launch arguments.
///
/// Linux launchers may pass `file://` URLs: the desktop entry uses `%U` because Liatir also handles
/// `liatir://` links. A relative path belongs to `cwd`, the launching process's directory, which
/// for a second instance is not this process's. A missing file is kept, so its import fails visibly.
pub fn lia_files_in_args<I, S>(args: I, cwd: &Path) -> Vec<PathBuf>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    args.into_iter()
        .filter_map(|arg| {
            let arg = arg.as_ref();
            let path = match Url::parse(arg) {
                Ok(url) if url.scheme() == "file" => url.to_file_path().ok()?,
                // A Windows path such as `C:\x.lia` parses as a URL whose scheme is the drive letter.
                // Any other URL, such as a `liatir://` link, is not a file.
                Ok(url) if url.scheme().len() > 1 => return None,
                _ => PathBuf::from(arg),
            };
            let is_lia = path.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("lia"));
            is_lia.then(|| if path.is_absolute() { path } else { cwd.join(path) })
        })
        .collect()
}

/// Queues `paths` for the main window and brings it forward.
pub fn queue_lia_files(app: &AppHandle, paths: Vec<PathBuf>) {
    if paths.is_empty() {
        return;
    }
    app.state::<OpenedFiles>()
        .0
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .extend(paths.into_iter().map(|path| path.to_string_lossy().into_owned()));
    // Before the main window exists this reaches no one; it drains the queue when it starts.
    let _ = app.emit_to("main", OPEN_FILES_EVENT, ());
    super::deeplink::focus_main_window(app);
}

/// Hands the queued files to the caller and empties the queue.
#[tauri::command]
pub fn lia_open_files_take(state: State<'_, OpenedFiles>) -> Vec<String> {
    std::mem::take(&mut *state.0.lock().unwrap_or_else(PoisonError::into_inner))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_only_lia_files_resolved_against_the_launch_directory() {
        let cwd = std::env::temp_dir();
        let found = lia_files_in_args(
            ["liatir", "--autostart", "plugin.LIA", "notes.txt", "liatir://open/plugin.lia"],
            &cwd,
        );
        assert_eq!(found, vec![cwd.join("plugin.LIA")]);
    }

    #[test]
    fn keeps_absolute_paths_and_accepts_file_urls() {
        let path = std::env::temp_dir().join("my plugin.lia");
        let url = Url::from_file_path(&path).expect("absolute path");
        let elsewhere = std::env::temp_dir().join("elsewhere");
        assert_eq!(
            lia_files_in_args([path.to_string_lossy().as_ref(), url.as_str()], &elsewhere),
            vec![path.clone(), path],
        );
    }
}
