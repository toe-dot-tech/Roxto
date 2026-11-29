import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PatchForge — Engineering Workbench",
  description: "Reproducible software-engineering challenges, patch review, and evaluation.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
