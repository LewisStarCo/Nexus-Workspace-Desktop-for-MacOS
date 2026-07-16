import { invoke } from "@tauri-apps/api/core";

import { getDefaultNexusData } from "@/src/core/config";
import {
  parseNexusData,
  serializeNexusData,
  type NexusStorage,
} from "@/src/core/storage";
import type { NexusData } from "@/src/shared/types";

export type DesktopStorageInvoker = <T>(command: string, args?: Record<string, unknown>) => Promise<T>;

export class DesktopStorageAdapter implements NexusStorage {
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(private readonly call: DesktopStorageInvoker = invoke) {}

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const next = this.writeQueue.then(operation, operation);
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  async load(): Promise<NexusData> {
    await this.writeQueue;
    const raw = await this.call<string | null>("desktop_load_data");
    return raw === null ? getDefaultNexusData() : parseNexusData(raw, "loaded");
  }

  async save(data: NexusData): Promise<void> {
    const serialized = serializeNexusData(data);
    await this.enqueue(() => this.call<void>("desktop_save_data", { contents: serialized }));
  }

  async clear(): Promise<void> {
    await this.enqueue(() => this.call<void>("desktop_clear_data"));
  }

  async exportData(): Promise<string> {
    return serializeNexusData(await this.load(), true);
  }

  previewImport(rawData: string): NexusData {
    return parseNexusData(rawData, "imported");
  }

  async importData(rawData: string): Promise<NexusData> {
    const migrated = this.previewImport(rawData);
    await this.save(migrated);
    return migrated;
  }

  async storageLocation(): Promise<string> {
    return this.call<string>("desktop_storage_location");
  }
}
