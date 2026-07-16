import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context); }
    catch (error) {
      if (/^\.{1,2}\//.test(specifier) && !/\.[a-z]+$/i.test(specifier)) {
        try { return nextResolve(`${specifier}.ts`, context); }
        catch { return nextResolve(`${specifier}/index.ts`, context); }
      }
      throw error;
    }
  },
});

const config = await import("../packages/nexus-core/src/core/config/index.ts");
const migrations = await import("../packages/nexus-core/src/core/migrations/index.ts");
const storage = await import("../packages/nexus-core/src/core/storage/index.ts");

const { CURRENT_SCHEMA_VERSION, getDefaultNexusData } = config;
const { migrateToCurrent, UnsupportedSchemaVersionError } = migrations;
const { InvalidNexusDataError, NexusDataRepository, parseNexusData, serializeNexusData } = storage;

class MemoryNexusStorage {
  data = getDefaultNexusData();
  async load() { return structuredClone(this.data); }
  async save(data) { this.data = structuredClone(migrateToCurrent(data)); }
  async clear() { this.data = getDefaultNexusData(); }
  async exportData() { return serializeNexusData(this.data, true); }
  async importData(raw) { this.data = parseNexusData(raw, "imported"); return this.load(); }
}

test("default Desktop data is current and complete", () => {
  const data = getDefaultNexusData(new Date("2026-07-16T12:00:00+08:00"));
  assert.equal(data.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.ok(data.resources.every((resource) => resource.type === "website" || resource.type === "application"));
  assert.ok(data.events.every((event) => Array.isArray(event.resources)));
});

test("unversioned Web data migrates without losing identifiers or AI settings", () => {
  const migrated = migrateToCurrent({
    username: "Lewis",
    categories: ["Coding"],
    resources: [{ id: "web-1", title: "Rust", url: "https://doc.rust-lang.org", category: "Coding" }],
    events: [{ id: "event-1", title: "Learn", date: "2026-07-16", startTime: "10:00", endTime: "11:00", resources: ["web-1"] }],
    aiPlanner: { provider: "Qwen", apiKey: "local-only", permissions: { planning: true } },
  });
  assert.equal(migrated.schemaVersion, CURRENT_SCHEMA_VERSION);
  assert.equal(migrated.resources[0].id, "web-1");
  assert.deepEqual(migrated.events[0].resources, ["web-1"]);
  assert.equal(migrated.aiPlanner.apiKey, "local-only");
});

test("invalid and future JSON are rejected before storage changes", () => {
  assert.throws(() => parseNexusData("not json"), InvalidNexusDataError);
  assert.throws(() => parseNexusData(JSON.stringify({ foo: "bar" })), InvalidNexusDataError);
  assert.throws(() => parseNexusData(JSON.stringify({ schemaVersion: 999, resources: [] })), UnsupportedSchemaVersionError);
});

test("NexusDataRepository serializes Desktop read-modify-write updates", async () => {
  const adapter = new MemoryNexusStorage();
  const repository = new NexusDataRepository(adapter);
  await Promise.all([
    repository.update(async (draft) => { await new Promise((resolve) => setTimeout(resolve, 10)); draft.settings.username = "updated"; }),
    repository.update((draft) => { draft.settings.theme = "light"; }),
  ]);
  const result = await repository.load();
  assert.equal(result.settings.username, "updated");
  assert.equal(result.settings.theme, "light");
});
