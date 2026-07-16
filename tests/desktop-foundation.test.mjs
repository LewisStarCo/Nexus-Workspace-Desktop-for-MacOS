import assert from "node:assert/strict";
import test from "node:test";

import { getDefaultNexusData } from "../packages/nexus-core/src/core/config/index.ts";
import { UnsupportedSchemaVersionError } from "../packages/nexus-core/src/core/migrations/index.ts";
import { DesktopStorageAdapter } from "../src/platform/desktop/DesktopStorageAdapter.ts";

test("Desktop storage uses Tauri commands and keeps Nexus migration semantics", async () => {
  let stored = null;
  const commands = [];
  const adapter = new DesktopStorageAdapter(async (command, args = {}) => {
    commands.push(command);
    if (command === "desktop_load_data") return stored;
    if (command === "desktop_save_data") { stored = args.contents; return; }
    if (command === "desktop_clear_data") { stored = null; return; }
    if (command === "desktop_storage_location") return "/Users/test/Library/Application Support/Nexus/nexus-data-v1.json";
    throw new Error(`Unexpected command ${command}`);
  });

  const defaults = await adapter.load();
  assert.equal(defaults.schemaVersion, 2);
  await adapter.save({ ...defaults, settings: { ...defaults.settings, username: "Desktop" } });
  assert.equal((await adapter.load()).settings.username, "Desktop");
  assert.match(await adapter.storageLocation(), /Application Support/);
  assert.deepEqual(commands.slice(0, 3), ["desktop_load_data", "desktop_save_data", "desktop_load_data"]);
});

test("Desktop import preview never writes and rejects future schema", async () => {
  let writes = 0;
  const adapter = new DesktopStorageAdapter(async (command) => {
    if (command === "desktop_save_data") writes += 1;
    return null;
  });
  const current = getDefaultNexusData();
  const preview = adapter.previewImport(JSON.stringify({ ...current, schemaVersion: 1 }));
  assert.equal(preview.schemaVersion, 2);
  assert.equal(writes, 0);
  assert.throws(
    () => adapter.previewImport(JSON.stringify({ ...current, schemaVersion: 999 })),
    UnsupportedSchemaVersionError,
  );
  assert.equal(writes, 0);
});
