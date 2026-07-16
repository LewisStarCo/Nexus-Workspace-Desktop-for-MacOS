# Nexus Desktop v19 · Desktop Foundation

> Navigation = Access · Workspace = Action

Nexus Desktop 是独立于 Nexus Web 的 macOS Desktop 工程。它使用 **Tauri 2 + Rust + Existing Nexus UI**，用于验证 Nexus 能否在不重写核心业务逻辑的前提下，从 Web Workspace 演进为 Desktop Personal Workspace。

v19 是基础版本，不是完整 Desktop 产品，也不会替代 Nexus Web。

## 当前完成内容

- Tauri 2 macOS Window，可以加载 Nexus v18.4 的 Workspace UI。
- `packages/nexus-core`：统一承载 NexusData、Resource、Event、Migration、业务规则和 Storage Contract。
- `DesktopPlatformAdapter`：Website 使用 macOS 默认浏览器打开。
- Application Resource：用户点击 → 查看信息 → 再次确认 → 按 `appIdentifier` 请求 macOS 打开。
- `DesktopStorageAdapter`：Promise API、串行写入、schema Migration、future schema 拒绝。
- Rust JSON Storage：原子替换，默认保存到：

```text
~/Library/Application Support/Nexus/nexus-data-v1.json
```

- Web ↔ Desktop JSON：选择文件、Migration、摘要预览、用户确认、保存。
- BYOK、Provider 和 AI 权限继续保存在 NexusData 中。
- AI 仍是 **Advisor, Not Decision Maker**，没有 Tauri、系统命令、Application Launch 或文件访问能力。

## 工程结构

```text
nexus-desktop/
├── app/                         # v18.4 UI snapshot + Desktop-only integrations
├── packages/
│   └── nexus-core/              # future standalone shared core package
│       └── src/
│           ├── core/
│           ├── modules/
│           ├── shared/
│           └── platform/
├── src/
│   ├── app/hooks/
│   └── platform/
│       ├── browser/             # UI compatibility only
│       └── desktop/             # Tauri adapters and Desktop UI boundaries
├── src-tauri/
│   ├── src/
│   ├── capabilities/
│   └── tauri.conf.json
├── docs/
└── tests/
```

## 开发环境

macOS 需要：

- Node.js 22.13+
- npm
- Rust stable（通过 rustup 安装）
- Xcode Command Line Tools

安装依赖：

```bash
npm install
```

启动 Desktop 开发窗口：

```bash
npm run tauri:dev
```

构建 macOS App / DMG：

```bash
npm run tauri:build
```

只验证前端静态输出：

```bash
npm run build
```

运行完整检查：

```bash
npm test
```

## Application Resource

Application Resource 不会通过扫描生成。用户必须自行创建并填写 macOS Bundle Identifier，例如：

```text
Visual Studio Code
com.microsoft.VSCode
```

点击 Application 时，Nexus 先展示确认界面。只有用户选择 **确认并打开** 后，`DesktopPlatformAdapter.launchApplication()` 才会调用 Rust。Rust 验证 Bundle Identifier，并通过 `/usr/bin/open -b` 请求 macOS 打开应用，不使用 shell。

Nexus 不会：

- 扫描 `/Applications`。
- 自动识别或匹配应用。
- 因 AI 建议而启动应用。
- 在后台自动重复执行。

## Web 与 Desktop 数据迁移

v19 没有云同步，也不会自动读取浏览器数据。

1. 在 Nexus Web 导出 Nexus JSON。
2. Desktop 打开 **管理资源 → Web ↔ Desktop 数据迁移**。
3. 选择 JSON 文件。
4. Desktop 检查 schema、执行 Migration 并显示分类/Resource/Event 摘要。
5. 用户点击 **确认并导入** 后才写入本地数据。

Desktop 也可以导出同一格式的 JSON，供 Web 恢复使用。非法 JSON、无关文件和 future schema 不会覆盖现有数据。

## 明确不包含

- SQLite、云同步、账户系统或跨设备同步。
- File、Folder、Shortcut Resource。
- 自动扫描或启动 Application。
- iOS、iPadOS、Android。
- AI Agent、后台自动工作流或系统控制。
- 对 Nexus Web v18.4 仓库的修改。

## 文档

- [架构分析](docs/ARCHITECTURE_ANALYSIS.md)
- [安全模型](docs/SECURITY_MODEL.md)
- [v19 回归清单](docs/V19_REGRESSION_CHECKLIST.md)

## 下一阶段建议

v19 验证完成后，可以将 `packages/nexus-core` 发布为私有 workspace/package，让 Web 与 Desktop 都以版本化依赖使用同一份模型与 Migration。之后再评估 SQLite、File/Folder Resource 或签名分发；这些不属于 v19。
