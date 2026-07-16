import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://nexus-navigation.vercel.app"),
  title: "Nexus Desktop · Personal Workspace",
  description: "Nexus Desktop v19 for macOS — local resources, focus and calendar in one calm workspace.",
  openGraph: {
    title: "Nexus · Personal Workspace",
    description: "Navigation = Access · Workspace = Action",
    type: "website",
    images: [{ url: "/og-v16.png", width: 1731, height: 909, alt: "Nexus Personal Workspace" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nexus · Personal Workspace",
    description: "Navigation = Access · Workspace = Action",
    images: ["/og-v16.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
