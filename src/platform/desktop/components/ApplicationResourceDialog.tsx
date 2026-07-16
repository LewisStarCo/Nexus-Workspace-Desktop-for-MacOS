"use client";

import { useState } from "react";

import type { ApplicationResource } from "@/src/shared/types";
import { desktopPlatform } from "../DesktopPlatformAdapter";

interface Props {
  application: ApplicationResource | null;
  onClose: () => void;
}

export function ApplicationResourceDialog({ application, onClose }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [message, setMessage] = useState("");
  if (!application) return null;

  function close() {
    setConfirming(false);
    setLaunching(false);
    setMessage("");
    onClose();
  }

  async function launch() {
    if (!application?.appIdentifier) return;
    setLaunching(true);
    setMessage("");
    try {
      await desktopPlatform.launchApplication(application.appIdentifier);
      setMessage("已请求 macOS 打开应用。Nexus 不会在后台再次启动它。");
      setConfirming(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "无法打开应用，请检查 App Identifier。");
    } finally {
      setLaunching(false);
    }
  }

  return <div className="calendar-modal" role="dialog" aria-modal="true" aria-label={`${application.name} 应用信息`}>
    <button className="modal-backdrop" onClick={close} aria-label="关闭" />
    <section className="ai-planner desktop-application-dialog">
      <header><div><small>APPLICATION RESOURCE · MACOS</small><h2>💻 {application.name}</h2></div><button onClick={close}>×</button></header>
      <p>{application.description || "已保存的 macOS Application Resource。"}</p>
      {application.appIdentifier && <label>App Identifier<input value={application.appIdentifier} readOnly /></label>}
      {!application.appIdentifier && <p className="desktop-warning">当前 Resource 没有 App Identifier。编辑后填写类似 <code>com.microsoft.VSCode</code> 才能打开。</p>}
      {confirming && <div className="desktop-launch-confirm"><strong>确认打开 {application.name}？</strong><p>只有这一次用户操作会被执行。AI、Calendar 和后台流程没有启动应用的权限。</p><div><button onClick={() => setConfirming(false)}>取消</button><button className="save-ai-settings" disabled={launching} onClick={() => void launch()}>{launching ? "正在请求…" : "确认并打开"}</button></div></div>}
      {message && <p className="desktop-status" role="status">{message}</p>}
      {!confirming && <div className="ai-save-row"><button onClick={close}>关闭</button><span /><button className="save-ai-settings" disabled={!application.appIdentifier} onClick={() => setConfirming(true)}>Open Application</button></div>}
    </section>
  </div>;
}
