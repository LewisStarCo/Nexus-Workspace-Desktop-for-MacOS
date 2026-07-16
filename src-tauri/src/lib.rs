use std::{
  fs::{self, OpenOptions},
  io::Write,
  path::{Path, PathBuf},
  process::Command,
  sync::Mutex,
};

use tauri::{AppHandle, Manager, State};

const DATA_FILE: &str = "nexus-data-v1.json";

struct StorageWriteLock(Mutex<()>);

fn data_path(app: &AppHandle) -> Result<PathBuf, String> {
  app.path()
    .home_dir()
    .map(|directory| directory.join("Library").join("Application Support").join("Nexus").join(DATA_FILE))
    .map_err(|error| format!("Unable to resolve Nexus data directory: {error}"))
}

fn write_atomic(path: &Path, contents: &str) -> Result<(), String> {
  let parent = path.parent().ok_or("Nexus data path has no parent directory")?;
  fs::create_dir_all(parent).map_err(|error| format!("Unable to create Nexus data directory: {error}"))?;
  let file_name = path.file_name().and_then(|name| name.to_str()).unwrap_or("nexus-data.json");
  let temporary = parent.join(format!(".{file_name}.tmp"));
  let mut file = OpenOptions::new()
    .create(true)
    .truncate(true)
    .write(true)
    .open(&temporary)
    .map_err(|error| format!("Unable to prepare Nexus data update: {error}"))?;
  file.write_all(contents.as_bytes()).map_err(|error| format!("Unable to write Nexus data: {error}"))?;
  file.sync_all().map_err(|error| format!("Unable to finish Nexus data write: {error}"))?;
  fs::rename(&temporary, path).map_err(|error| format!("Unable to replace Nexus data safely: {error}"))?;
  Ok(())
}

fn valid_bundle_identifier(value: &str) -> bool {
  let trimmed = value.trim();
  trimmed.len() <= 255
    && trimmed.split('.').count() >= 2
    && trimmed.split('.').all(|segment| {
      !segment.is_empty()
        && segment.chars().all(|character| character.is_ascii_alphanumeric() || character == '-' || character == '_')
    })
}

#[tauri::command]
fn desktop_load_data(app: AppHandle, lock: State<'_, StorageWriteLock>) -> Result<Option<String>, String> {
  let _guard = lock.0.lock().map_err(|_| "Nexus storage lock is unavailable")?;
  let path = data_path(&app)?;
  match fs::read_to_string(path) {
    Ok(contents) => Ok(Some(contents)),
    Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(None),
    Err(error) => Err(format!("Unable to read Nexus data: {error}")),
  }
}

#[tauri::command]
fn desktop_save_data(app: AppHandle, lock: State<'_, StorageWriteLock>, contents: String) -> Result<(), String> {
  let _guard = lock.0.lock().map_err(|_| "Nexus storage lock is unavailable")?;
  write_atomic(&data_path(&app)?, &contents)
}

#[tauri::command]
fn desktop_clear_data(app: AppHandle, lock: State<'_, StorageWriteLock>) -> Result<(), String> {
  let _guard = lock.0.lock().map_err(|_| "Nexus storage lock is unavailable")?;
  let path = data_path(&app)?;
  match fs::remove_file(path) {
    Ok(()) => Ok(()),
    Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
    Err(error) => Err(format!("Unable to clear Nexus data: {error}")),
  }
}

#[tauri::command]
fn desktop_storage_location(app: AppHandle) -> Result<String, String> {
  data_path(&app).map(|path| path.to_string_lossy().into_owned())
}

fn ensure_json_path(path: &Path) -> Result<(), String> {
  if path.extension().and_then(|extension| extension.to_str()).is_some_and(|extension| extension.eq_ignore_ascii_case("json")) {
    Ok(())
  } else {
    Err("Nexus import and export files must use the .json extension".into())
  }
}

#[tauri::command]
fn desktop_read_json_file(path: String) -> Result<String, String> {
  let path = PathBuf::from(path);
  ensure_json_path(&path)?;
  let metadata = fs::metadata(&path).map_err(|error| format!("Unable to inspect selected file: {error}"))?;
  if !metadata.is_file() || metadata.len() > 25 * 1024 * 1024 {
    return Err("Selected backup must be a JSON file smaller than 25 MB".into());
  }
  fs::read_to_string(path).map_err(|error| format!("Unable to read selected backup: {error}"))
}

#[tauri::command]
fn desktop_write_json_file(path: String, contents: String) -> Result<(), String> {
  let path = PathBuf::from(path);
  ensure_json_path(&path)?;
  write_atomic(&path, &contents)
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
  let parsed = tauri::Url::parse(&url).map_err(|_| "Invalid URL")?;
  if parsed.scheme() != "http" && parsed.scheme() != "https" {
    return Err("Nexus only opens HTTP or HTTPS URLs".into());
  }
  let output = Command::new("/usr/bin/open")
    .arg(parsed.as_str())
    .output()
    .map_err(|error| format!("Unable to open the default browser: {error}"))?;
  if output.status.success() { Ok(()) } else { Err(String::from_utf8_lossy(&output.stderr).trim().to_string()) }
}

#[tauri::command]
fn launch_application(app_identifier: String) -> Result<(), String> {
  if !valid_bundle_identifier(&app_identifier) {
    return Err("Application Identifier must be a valid macOS bundle identifier".into());
  }
  let output = Command::new("/usr/bin/open")
    .args(["-b", app_identifier.trim()])
    .output()
    .map_err(|error| format!("Unable to request application launch: {error}"))?;
  if output.status.success() { Ok(()) } else { Err(String::from_utf8_lossy(&output.stderr).trim().to_string()) }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_dialog::init())
    .manage(StorageWriteLock(Mutex::new(())))
    .invoke_handler(tauri::generate_handler![
      desktop_load_data,
      desktop_save_data,
      desktop_clear_data,
      desktop_storage_location,
      desktop_read_json_file,
      desktop_write_json_file,
      open_external_url,
      launch_application,
    ])
    .run(tauri::generate_context!())
    .expect("error while running Nexus Desktop");
}

#[cfg(test)]
mod tests {
  use super::{valid_bundle_identifier, write_atomic};

  #[test]
  fn validates_bundle_identifiers() {
    assert!(valid_bundle_identifier("com.microsoft.VSCode"));
    assert!(!valid_bundle_identifier("VS Code"));
    assert!(!valid_bundle_identifier("com..invalid"));
  }

  #[test]
  fn atomic_writer_replaces_complete_content() {
    let directory = std::env::temp_dir().join(format!("nexus-desktop-test-{}", std::process::id()));
    std::fs::create_dir_all(&directory).unwrap();
    let file = directory.join("nexus-data-v1.json");
    write_atomic(&file, "first").unwrap();
    write_atomic(&file, "second").unwrap();
    assert_eq!(std::fs::read_to_string(&file).unwrap(), "second");
    let _ = std::fs::remove_dir_all(directory);
  }
}
