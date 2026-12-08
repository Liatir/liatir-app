use base64::{engine::general_purpose, Engine as _};
use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Component, Path, PathBuf};
use tauri::{AppHandle, Manager};

/// Base data dir: app_data_dir/.liatir/.main/data
fn data_root(app: &AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_data_dir()
        .map_err(|e| e.to_string())?
        .join(".liatir")
        .join(".main")
        .join("data");
    Ok(base)
}

/// Sanitize a single path segment: no separators, no traversal, no empties.
fn safe_segment(seg: &str) -> Result<String, String> {
    let clean = seg.trim();
    if clean.is_empty() || clean == "." || clean == ".." {
        return Err(format!("invalid name segment: {seg:?}"));
    }
    if clean.contains('/') || clean.contains('\\') || clean.contains(std::path::is_separator) {
        return Err(format!("name segment may not contain path separators: {seg:?}"));
    }
    Ok(clean.to_string())
}

/// A folder in the data folder, named by its path there.
fn safe_folder(folder: &str) -> Result<PathBuf, String> {
    let parts = Path::new(folder).components();
    if !parts.clone().all(|part| matches!(part, Component::Normal(_))) {
        return Err(format!("invalid folder: {folder:?}"));
    }
    // Rebuilt from its parts, it has this system's separators.
    Ok(parts.collect())
}

/// Saves a file that a Plugin or a Script returned as content, and returns its path. `dir` is the
/// output folder of the run, so that no run replaces the files of another. `content` is text, or
/// base64 with `is_base64`.
#[tauri::command]
pub fn lia_plugin_save_output(
    app: AppHandle,
    dir: String,
    file_name: String,
    content: String,
    is_base64: bool,
) -> Result<String, String> {
    let name = safe_segment(&file_name)?;
    let dir = data_root(&app)?.join(safe_folder(&dir)?);
    let bytes = if is_base64 {
        general_purpose::STANDARD
            .decode(content.as_bytes())
            .map_err(|e| format!("base64 decode failed: {e}"))?
    } else {
        content.into_bytes()
    };
    let dest = save_new(&dir, &name, &bytes).map_err(|e| format!("cannot save {name}: {e}"))?;
    Ok(dest.to_string_lossy().to_string())
}

/// Saves `bytes` as `name` in `dir`, or in a numbered folder there when that name is taken: two
/// outputs of one run may have the same.
fn save_new(dir: &Path, name: &str, bytes: &[u8]) -> io::Result<PathBuf> {
    let mut dest = dir.join(name);
    let mut number = 2;
    loop {
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)?;
        }
        match File::create_new(&dest) {
            Ok(mut file) => return file.write_all(bytes).map(|()| dest),
            Err(e) if e.kind() == io::ErrorKind::AlreadyExists => {
                dest = dir.join(number.to_string()).join(name);
                number += 1;
            }
            Err(e) => return Err(e),
        }
    }
}

/// Delete a file previously saved by a .lia plugin. The path MUST live inside the
/// app data dir (`.liatir/.main/data`) — arbitrary deletes are rejected.
#[tauri::command]
pub fn lia_plugin_delete_output(app: AppHandle, path: String) -> Result<(), String> {
    let root = data_root(&app)?;
    let target = PathBuf::from(&path);

    // Canonicalize the root; the target may not exist after deletion attempts,
    // so compare against the (lexical) path prefix instead.
    let root_canon = std::fs::canonicalize(&root).unwrap_or(root);
    let target_canon = std::fs::canonicalize(&target).unwrap_or_else(|_| target.clone());

    if !target_canon.starts_with(&root_canon) {
        return Err("refusing to delete a file outside the app data directory".into());
    }

    if target_canon.exists() {
        std::fs::remove_file(&target_canon).map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn files_of_one_name_never_replace_each_other() {
        let root = std::env::temp_dir().join(format!("liatir-plugin-files-{}", uuid::Uuid::new_v4()));
        let dir = root.join("runs").join("a").join("output");
        for (content, place) in [("one", "report.csv"), ("two", "2/report.csv"), ("three", "3/report.csv")] {
            assert_eq!(save_new(&dir, "report.csv", content.as_bytes()).unwrap(), dir.join(place));
        }
        for (content, place) in [("one", "report.csv"), ("two", "2/report.csv"), ("three", "3/report.csv")] {
            assert_eq!(fs::read_to_string(dir.join(place)).unwrap(), content);
        }
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn a_folder_stays_in_the_data_folder() {
        assert!(safe_folder("workspaces/w/runs/a/output").is_ok());
        assert!(safe_folder("runs/../../secrets").is_err());
        assert!(safe_folder("/etc").is_err());
    }
}
