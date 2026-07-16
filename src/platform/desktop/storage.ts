import { NexusDataRepository } from "@/src/core/storage";
import { DesktopStorageAdapter } from "./DesktopStorageAdapter";

export const desktopStorage = new DesktopStorageAdapter();
export const desktopRepository = new NexusDataRepository(desktopStorage);
