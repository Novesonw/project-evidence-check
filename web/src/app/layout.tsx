import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "项目证据体检 — 把课程项目变成可核验的求职证据",
    template: "%s · 项目证据体检",
  },
  description:
    "输入一个公开 GitHub 仓库，从六个维度检查它能不能支撑简历里的项目经历：每条结论附证据、修复建议，并支持修复后复测。",
  applicationName: "项目证据体检",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-paper text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only z-50 rounded-full bg-forest px-4 py-2 text-sm text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          跳到主要内容
        </a>
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          {children}
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
