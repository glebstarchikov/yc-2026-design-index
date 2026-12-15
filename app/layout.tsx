import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
  colorScheme: "light",
};

export const metadata: Metadata = {
  title: "YC 2026 Design Index: 409 landing pages from W26 and S26",
  description: "Screenshots, design tokens and research on 409 Y Combinator Winter 2026 and Summer 2026 landing pages, with a REST API, llms.txt and a remote MCP server for coding agents.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
