"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Hit = {
  id: string;
  name: string;
  nameZh: string;
  description?: string;
  category?: { id: string; name: string; nameZh: string } | null;
};

const DEBOUNCE_MS = 180;
const MAX_HITS = 6;

export function SearchPalette() {
  const router = useRouter();
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // "/" focuses input, Esc clears / blurs
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        const t = e.target as HTMLElement | null;
        const tag = t?.tagName;
        const editable =
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          (t && (t as HTMLElement).isContentEditable);
        if (editable) return;
        e.preventDefault();
        inputRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && document.activeElement === inputRef.current) {
        e.preventDefault();
        if (query) {
          setQuery("");
        } else {
          inputRef.current?.blur();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [query]);

  // close dropdown on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  // debounced search
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setHits([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const handle = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(
          `/api/materials?search=${encodeURIComponent(q)}`,
          { signal: ctrl.signal, cache: "no-store" }
        );
        if (!res.ok) throw new Error(String(res.status));
        const data: Hit[] = await res.json();
        setHits(data.slice(0, MAX_HITS));
        setActive(0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setHits([]);
        }
      } finally {
        setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [query]);

  const go = useCallback(
    (hit: Hit) => {
      setFocused(false);
      setQuery("");
      router.push(`/materials/${hit.id}`);
    },
    [router]
  );

  const lastNavRef = useRef(0);
  const ARROW_REPEAT_MS = 120;

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      // throttle hold-down repeat so it doesn't fly past entries
      const now = performance.now();
      if (e.repeat && now - lastNavRef.current < ARROW_REPEAT_MS) return;
      lastNavRef.current = now;
      if (!hits.length) return;
      setActive((i) =>
        e.key === "ArrowDown"
          ? (i + 1) % hits.length
          : (i - 1 + hits.length) % hits.length
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = hits[active];
      if (hit) go(hit);
    }
  };

  const showDropdown = focused && query.trim() !== "";

  // keep the active option visible inside the scrollable list
  useEffect(() => {
    if (!showDropdown) return;
    const ul = listRef.current;
    if (!ul) return;
    const item = ul.children[active] as HTMLElement | undefined;
    if (!item) return;
    const itemTop = item.offsetTop;
    const itemBottom = itemTop + item.offsetHeight;
    if (itemTop < ul.scrollTop) {
      ul.scrollTop = itemTop;
    } else if (itemBottom > ul.scrollTop + ul.clientHeight) {
      ul.scrollTop = itemBottom - ul.clientHeight;
    }
  }, [active, hits.length, showDropdown]);

  return (
    <div ref={rootRef} className="relative">
      {/* Inline search input */}
      <label
        className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[var(--radius-sm)] border bg-[var(--surface)]/60 transition-colors ${
          focused
            ? "border-[var(--line-strong)] bg-[var(--surface)]"
            : "border-[var(--line)] hover:border-[var(--line-strong)] hover:bg-[var(--surface)]"
        }`}
      >
        <svg
          className="w-3.5 h-3.5 text-[var(--ink-soft)] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <circle cx="11" cy="11" r="7" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={onInputKey}
          placeholder="检索材料 · 亚克力 / ACRYLIC…"
          aria-label="搜索材料"
          autoComplete="off"
          spellCheck={false}
          className="flex-1 min-w-0 bg-transparent outline-none border-0 font-mono text-[10px] tracking-[0.28em] uppercase text-[var(--ink)] placeholder:text-[var(--ink-soft)]"
        />
        <kbd className="hidden sm:inline-block font-mono text-[10px] leading-none px-1.5 py-1 border border-[var(--line)] rounded-sm text-[var(--ink-faint)]">
          {focused ? "ESC" : "/"}
        </kbd>
      </label>

      {/* Dropdown — anchored under the input, same width */}
      {showDropdown && (
        <div
          role="listbox"
          aria-label="搜索结果"
          data-no-snap
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 bg-[var(--paper)] border border-[var(--line-strong)] rounded-[var(--radius-md)] shadow-[0_24px_56px_-28px_rgba(20,18,15,0.4)] overflow-hidden"
        >
          {loading && hits.length === 0 ? (
            <p className="px-4 py-5 text-center font-mono text-[10px] tracking-[0.28em] uppercase text-[var(--ink-faint)]">
              Searching…
            </p>
          ) : hits.length === 0 ? (
            <p className="px-4 py-5 text-center font-mono text-[10px] tracking-[0.28em] uppercase text-[var(--ink-faint)]">
              No matches
            </p>
          ) : (
            <ul
              ref={listRef}
              className="search-scroll max-h-[280px] overflow-y-auto overscroll-contain"
            >
              {hits.map((hit, idx) => {
                const isActive = idx === active;
                return (
                  <li key={hit.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActive(idx)}
                      onMouseDown={(e) => {
                        // prevent input blur before click
                        e.preventDefault();
                      }}
                      onClick={() => go(hit)}
                      className={`w-full flex items-baseline gap-3 px-4 py-2.5 text-left border-l-2 transition-colors ${
                        isActive
                          ? "bg-[var(--surface-2)] border-[var(--accent)]"
                          : "border-transparent hover:bg-[var(--surface-2)]/60"
                      }`}
                    >
                      <span className="font-mono text-[9px] tracking-widest uppercase text-[var(--ink-faint)] tabular-nums w-5 shrink-0">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-serif text-base text-[var(--ink)] leading-tight truncate">
                          {hit.nameZh}
                        </span>
                        <span className="mt-0.5 block font-mono text-[9px] tracking-[0.22em] uppercase text-[var(--ink-faint)] truncate">
                          {hit.name}
                          {hit.category ? ` · ${hit.category.nameZh}` : ""}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[9px] tracking-[0.28em] uppercase transition-colors ${
                          isActive
                            ? "text-[var(--accent)]"
                            : "text-[var(--ink-faint)]"
                        }`}
                      >
                        ↵
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
