# Nexus Desktop v19 Regression Checklist

## Shared core

- [ ] 无版本 v18 数据迁移到当前 schema。
- [ ] Resource 与 Event ID 关联保持不变。
- [ ] future schema 被拒绝且原文件不被覆盖。
- [ ] AI Provider、BYOK 和三项权限能够保存和恢复。

## Desktop storage

- [ ] 首次启动生成默认 NexusData。
- [ ] 修改 Resource/Event 后重新启动仍然存在。
- [ ] 数据位于 `~/Library/Application Support/Nexus/nexus-data-v1.json`。
- [ ] 写入失败时旧文件仍保持完整。
- [ ] 连续快速修改按顺序保存。

## Platform

- [ ] Website 在系统默认浏览器打开。
- [ ] `javascript:` 与非 HTTP(S) URL 被拒绝。
- [ ] Application 没有 Identifier 时不可打开。
- [ ] 点击 Application 后必须出现确认界面。
- [ ] 取消确认不会调用 Rust。
- [ ] 合法 Bundle Identifier 可请求 macOS 打开应用。
- [ ] 不扫描 Applications、文件或文件夹。

## Import / Export

- [ ] 选择 Web JSON 后只显示预览，不立即保存。
- [ ] 摘要显示 schema、分类、Resource、Event 和 Provider，不显示 API Key。
- [ ] 点击确认后才保存。
- [ ] 取消、非法 JSON、future schema 不改变现有数据。
- [ ] Desktop 导出 JSON 可被 Desktop 重新导入。

## Existing Nexus UI

- [ ] Navigation、Resource、分类、排序和搜索可用。
- [ ] Calendar 日/周视图、拖动和重复 Event 可用。
- [ ] Today's Focus、每日/每周进度可用。
- [ ] AI Calendar/Category/Planning 建议仍需用户确认。
- [ ] 亮色和暗色主题可用。

## Build

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test:unit`
- [ ] `npm run build`
- [ ] `cargo test --manifest-path src-tauri/Cargo.toml`
- [ ] `npm run tauri:dev`
- [ ] `npm run tauri:build`
