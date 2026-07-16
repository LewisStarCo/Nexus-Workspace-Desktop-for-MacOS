"use client";

import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import { useEffect, useState } from "react";

import type { NexusData } from "@/src/shared/types";
import { desktopStorage } from "../storage";

interface Props {
  onImported: (data: NexusData) => void;
}

interface ImportPreview {
  rawData: string;
  data: NexusData;
  path: string;
}

export function DesktopDataTransfer({ onImported }: Props) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [location, setLocation] = useState("");

  useEffect(() => {
    void desktopStorage.storageLocation().then(setLocation).catch(() => undefined);
  }, []);

  async function selectImport() {
    setBusy(true);
    setMessage("");
    try {
      const selection = await open({ multiple: false, directory: false, filters: [{ name: "Nexus JSON", extensions: ["json"] }] });
      if (typeof selection !== "string") return;
      const rawData = await invoke<string>("desktop_read_json_file", { path: selection });
      const data = desktopStorage.previewImport(rawData);
      setPreview({ rawData, data, path: selection });
      setMessage("预览完成。确认前不会改动 Desktop 数据。");
    } catch (error) {
      setPreview(null);
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function confirmImport() {
    if (!preview) return;
    setBusy(true);
    try {
      const imported = await desktopStorage.importData(preview.rawData);
      onImported(imported);
      setPreview(null);
      setMessage("导入完成。原文件仅被读取，没有上传到服务器。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  async function exportData() {
    setBusy(true);
    setMessage("");
    try {
      const path = await save({ defaultPath: `nexus-data-${new Date().toISOString().slice(0, 10)}.json`, filters: [{ name: "Nexus JSON", extensions: ["json"] }] });
      if (!path) return;
      await invoke("desktop_write_json_file", { path, contents: await desktopStorage.exportData() });
      setMessage("已导出 Nexus JSON。可在 Web 的数据恢复流程中使用。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return <section className="setting-section desktop-transfer">
    <div className="setting-title"><h3>Web ↔ Desktop 数据迁移</h3><span>JSON</span></div>
    <p className="field-help">当前没有自动同步。导入文件会先完成 schema 检查、Migration 和摘要预览，只有确认后才保存。</p>
    <div className="desktop-transfer-actions"><button disabled={busy} onClick={() => void selectImport()}>选择 Nexus JSON</button><button disabled={busy} onClick={() => void exportData()}>导出 Desktop JSON</button></div>
    {preview && <div className="desktop-import-preview"><small>IMPORT PREVIEW</small><strong>{preview.path.split("/").pop()}</strong><div><span>Schema <b>v{preview.data.schemaVersion}</b></span><span>分类 <b>{preview.data.categories.length}</b></span><span>Resource <b>{preview.data.resources.length}</b></span><span>Event <b>{preview.data.events.length}</b></span></div><p>用户名：{preview.data.settings.username || "未设置"} · AI Provider：{preview.data.aiPlanner.provider}。API Key 不会在摘要中显示。</p><footer><button onClick={() => setPreview(null)}>取消</button><button className="save-ai-settings" disabled={busy} onClick={() => void confirmImport()}>确认并导入</button></footer></div>}
    {message && <p className="desktop-status" role="status">{message}</p>}
    {location && <p className="desktop-storage-path">本地数据：<code>{location}</code></p>}
  </section>;
}
