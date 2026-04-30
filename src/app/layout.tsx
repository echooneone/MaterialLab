import type { Metadata } from "next";
import { Instrument_Serif, Manrope, JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import { LightboxProvider } from "@/components/Lightbox";
import { ScrollToTop } from "@/components/ScrollToTop";
import "./globals.css";

const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const sans = Manrope({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MaterialLa",
  description: "一份关于材料的样本册：参数、工艺与场景。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      className={`${serif.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LightboxProvider>
          <SiteNav />
          <div className="flex-1">{children}</div>
          <SiteFooter />
          <ScrollToTop />
        </LightboxProvider>
      </body>
    </html>
  );
}

function SiteNav() {
  return (
    <nav className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/80 backdrop-blur-md">
      <div className="max-w-[1280px] mx-auto px-6 md:px-10 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-baseline gap-3">
          <span className="font-serif text-xl tracking-tight text-[var(--ink)]">
            Material<span className="italic text-[var(--accent)]">Lab</span>
          </span>
          <span className="eyebrow hidden sm:inline">材料样本册</span>
        </Link>
        <div className="flex items-center gap-7 text-sm">
          <Link
            href="/"
            className="text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
          >
            索引
          </Link>
          <Link
            href="/admin"
            className="text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors font-mono text-xs uppercase tracking-wider"
          >
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}

function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="mt-24 border-t border-[var(--line)]">
      <div className="max-w-[1280px] mx-auto px-6 md:px-10 py-10 flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
        <div>
          <div className="font-serif text-3xl text-[var(--ink)]">
            Material<span className="italic text-[var(--accent)]">Lab</span>
          </div>
          <p className="mt-2 text-sm text-[var(--ink-soft)] max-w-md">
            一份关于材料的样本册 — 参数、工艺、纹理与应用场景。
          </p>
        </div>
        <div className="text-xs font-mono uppercase tracking-widest text-[var(--ink-faint)]">
          © 沪ICP备2023018980号
        </div>
      </div>
    </footer>
  );
}
