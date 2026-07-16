import { invoke } from "@tauri-apps/api/core";

import {
  assertHttpUrl,
  type PlatformAdapter,
} from "@/src/platform/PlatformAdapter";

export type TauriInvoker = <T>(command: string, args?: Record<string, unknown>) => Promise<T>;

export class DesktopPlatformAdapter implements PlatformAdapter {
  readonly kind = "desktop" as const;

  constructor(private readonly call: TauriInvoker = invoke) {}

  async openExternalUrl(value: string): Promise<void> {
    await this.call("open_external_url", { url: assertHttpUrl(value) });
  }

  supportsApplicationLaunch(): boolean { return true; }

  async launchApplication(appIdentifier: string): Promise<void> {
    const identifier = appIdentifier.trim();
    if (!identifier) throw new Error("Application Resource 没有 App Identifier。");
    await this.call("launch_application", { appIdentifier: identifier });
  }

  supportsFileResources(): boolean { return false; }
  supportsFolderResources(): boolean { return false; }
  supportsNotifications(): boolean { return false; }
  supportsGlobalShortcuts(): boolean { return false; }
}

export const desktopPlatform = new DesktopPlatformAdapter();
