import type { PlatformAdapter } from "@/src/platform/PlatformAdapter";
import { desktopPlatform } from "./desktop/DesktopPlatformAdapter";

/** The single platform selection point for the Desktop application. */
export const platformAdapter: PlatformAdapter = desktopPlatform;
