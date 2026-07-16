import type { NexusData } from "../../shared/types";
import { migrateToCurrent, UnsupportedSchemaVersionError } from "../migrations";

export class InvalidNexusDataError extends Error {
  readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "InvalidNexusDataError";
    this.cause = cause;
  }
}

const NEXUS_FIELDS = new Set([
  "schemaVersion", "settings", "username", "zones", "theme", "searchEngine",
  "categories", "resources", "links", "events", "focusTasks", "aiPlanner",
]);

function isCandidate(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value).some((key) => NEXUS_FIELDS.has(key));
}

export function parseNexusData(rawData: string, action = "read"): NexusData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch (error) {
    throw new InvalidNexusDataError(`Nexus data could not be ${action}: invalid JSON. Existing data was not changed.`, error);
  }
  if (!isCandidate(parsed)) {
    throw new InvalidNexusDataError(`Nexus data could not be ${action}: the file is not a Nexus backup. Existing data was not changed.`);
  }
  try {
    return migrateToCurrent(parsed);
  } catch (error) {
    if (error instanceof UnsupportedSchemaVersionError) throw error;
    throw new InvalidNexusDataError(`Nexus data could not be ${action}: migration failed. Existing data was not changed.`, error);
  }
}

export function serializeNexusData(data: NexusData, pretty = false): string {
  const normalized = migrateToCurrent(data);
  return JSON.stringify(normalized, null, pretty ? 2 : undefined);
}
