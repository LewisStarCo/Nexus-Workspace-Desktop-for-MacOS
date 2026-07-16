# Desktop Security Model

- Nexus Desktop never scans `/Applications` or user files.
- Application launch requires a user click, a confirmation screen and a stored `appIdentifier`.
- Bundle identifiers are validated before `/usr/bin/open -b` is invoked without a shell.
- Website URLs are restricted to HTTP(S) and open in the system browser.
- AI code has no reference to `DesktopPlatformAdapter`, Tauri `invoke`, filesystem paths or commands.
- Imported JSON is parsed and migrated before preview; storage is not changed until explicit confirmation.
- Unsupported future schemas and malformed backups leave existing data untouched.
- File, Folder, Shortcut, notifications and global shortcuts remain unsupported in v19.
