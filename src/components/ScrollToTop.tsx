"use client";

import { useEffect, useState } from "react";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

  return (
    <button
      onClick={toTop}
      aria-label="Back to top"
      className={`fixed z-50 bottom-6 right-6 md:bottom-10 md:right-10 group inline-flex items-center gap-2 pl-4 pr-3 h-11 rounded-full border border-[var(--line-strong)] bg-[var(--paper)]/90 backdrop-blur-md text-[var(--ink)] shadow-[0_18px_40px_-24px_rgba(26,25,22,0.4)] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      } hover:bg-[var(--ink)] hover:text-[var(--paper)] hover:border-[var(--ink)]`}
    >
      <span className="font-mono text-[10px] uppercase tracking-[0.2em]">
        Top
      </span>
      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-current group-hover:-translate-y-0.5 transition-transform">
        ↑
      </span>
    </button>
  );
}
