# Nexus Desktop v19 Architecture Analysis

## Reusable v18.4 foundations

- `NexusData`, Website/Application Resource unions, Event and recurrence models.
- Sequential schema migration and future-schema rejection.
- Promise-based `NexusStorage` and serialized `NexusDataRepository`.
- Navigation, Resource, Calendar, Focus, Settings, Import/Export and AI validation domain rules.
- The existing Nexus visual language and React UI.

## Browser-dependent code

- `LocalStorageAdapter`, browser `storage` events and `window.open`.
- Browser extension message bridges and extension downloads.
- OAuth scripts and browser file inputs.
- Browser capability reporting.

## Shared-core boundary

`packages/nexus-core` contains platform-neutral types, migrations, storage contracts and domain rules. It is deliberately a workspace package so it can become a separately versioned `nexus-core` package without moving UI or Tauri code again.

## Desktop boundary

- TypeScript `DesktopPlatformAdapter` is the only UI-facing system capability surface.
- TypeScript `DesktopStorageAdapter` validates and migrates data before invoking Rust.
- Rust owns the application-support JSON file, atomic replacement, external URL opening and bundle-identifier launch request.
- AI modules do not import the Desktop adapter and cannot call native commands.

## Risks and mitigations

1. **Static routing**: Next uses static export and trailing slashes for Tauri assets.
2. **Data corruption**: writes go to a temporary file and are synced before atomic replacement.
3. **Future schema**: migration rejects versions newer than the current client.
4. **Application execution**: only an explicit UI action after confirmation invokes a validated bundle identifier.
5. **Long-term UI fork**: the initial UI is a v18.4 snapshot, while business code is already isolated in `packages/nexus-core`; future releases should version the UI/core contracts rather than copy changes manually.
6. **No automatic synchronization**: Web/Desktop transfer is explicit JSON export/import with preview and confirmation.
