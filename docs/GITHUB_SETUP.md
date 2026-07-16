# Create the independent GitHub repository

Nexus Desktop must not be uploaded inside `nexus-navigation` or deployed through Vercel.

1. On GitHub choose **New repository**.
2. Repository name: `nexus-desktop`.
3. Do not add another README, `.gitignore` or license during creation.
4. Upload the contents of the delivered `nexus-desktop-v19` source folder to the repository root.
5. Keep `node_modules`, `.next`, `out` and `src-tauri/target` out of GitHub.

Expected root:

```text
nexus-desktop/
├── app/
├── packages/
├── src/
├── src-tauri/
├── docs/
├── package.json
└── README.md
```

This repository is a local macOS/Tauri application. Do not connect it to the existing Nexus Vercel project.
