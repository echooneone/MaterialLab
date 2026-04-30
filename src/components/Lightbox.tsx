"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

type LightboxItem = { src: string; alt?: string; caption?: string };

type Ctx = {
  open: (items: LightboxItem[], index?: number) => void;
};

const LightboxContext = createContext<Ctx | null>(null);

export function useLightbox() {
  const ctx = useContext(LightboxContext);
  if (!ctx) throw new Error("useLightbox must be inside <LightboxProvider>");
  return ctx;
}

const MIN_SCALE = 0.2;
const MAX_SCALE = 6;

export function LightboxProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<LightboxItem[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);

  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    baseX: number;
    baseY: number;
  }>({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  const reset = useCallback(() => {
    setScale(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  }, []);

  const open = useCallback(
    (next: LightboxItem[], i = 0) => {
      setItems(next);
      setIndex(i);
      setVisible(true);
      reset();
    },
    [reset]
  );

  const close = useCallback(() => setVisible(false), []);
  const prev = useCallback(() => {
    setIndex((i) => (i - 1 + items.length) % items.length);
    reset();
  }, [items.length, reset]);
  const next = useCallback(() => {
    setIndex((i) => (i + 1) % items.length);
    reset();
  }, [items.length, reset]);

  const zoomBy = useCallback((factor: number) => {
    setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor)));
  }, []);
  const rotateBy = useCallback((deg: number) => {
    setRotation((r) => r + deg);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "+" || e.key === "=") zoomBy(1.2);
      else if (e.key === "-" || e.key === "_") zoomBy(1 / 1.2);
      else if (e.key === "0") reset();
      else if (e.key.toLowerCase() === "r") rotateBy(90);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, close, prev, next, zoomBy, rotateBy, reset]);

  // Wheel must be non-passive to preventDefault
  const stageRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !visible) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
      setScale((s) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s * factor)));
    };
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, [visible]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (scale <= 1) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: offset.x,
      baseY: offset.y,
    };
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    setOffset({
      x: dragRef.current.baseX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.baseY + (e.clientY - dragRef.current.startY),
    });
  };
  const onPointerUp = () => {
    dragRef.current.active = false;
    setDragging(false);
  };

  const current = items[index];

  return (
    <LightboxContext.Provider value={{ open }}>
      {children}
      {visible && current && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] bg-[var(--ink)]/95 backdrop-blur-sm select-none animate-[fadeIn_.3s_ease]"
          onClick={close}
        >
          {/* Top bar */}
          <div
            className="absolute top-0 left-0 right-0 flex items-center justify-between px-6 md:px-10 py-5 text-[var(--paper)] font-mono text-xs uppercase tracking-widest z-20"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="opacity-70">
              Plate · {String(index + 1).padStart(2, "0")} /{" "}
              {String(items.length).padStart(2, "0")}
            </span>
            <button
              onClick={close}
              className="hover:text-[var(--accent-soft)] transition-colors"
              aria-label="Close"
            >
              Close ✕
            </button>
          </div>

          {/* Prev */}
          {items.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                prev();
              }}
              className="absolute left-3 md:left-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-[var(--paper)]/30 text-[var(--paper)] hover:bg-[var(--paper)] hover:text-[var(--ink)] transition-colors flex items-center justify-center z-20"
              aria-label="Previous"
            >
              ←
            </button>
          )}

          {/* Image stage */}
          <div
            ref={stageRef}
            className="absolute inset-0 flex items-center justify-center overflow-hidden"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={(e) => e.stopPropagation()}
            onDoubleClick={(e) => {
              e.stopPropagation();
              if (scale === 1) zoomBy(2);
              else reset();
            }}
            style={{
              cursor:
                scale > 1
                  ? dragging
                    ? "grabbing"
                    : "grab"
                  : "zoom-in",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.src}
              alt={current.alt || ""}
              draggable={false}
              className="max-w-[88vw] max-h-[78vh] object-contain rounded-[var(--radius-md)] shadow-2xl will-change-transform pointer-events-none"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
                transition: dragging
                  ? "none"
                  : "transform 0.25s cubic-bezier(0.22,1,0.36,1)",
              }}
            />
          </div>

          {/* Next */}
          {items.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                next();
              }}
              className="absolute right-3 md:right-8 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border border-[var(--paper)]/30 text-[var(--paper)] hover:bg-[var(--paper)] hover:text-[var(--ink)] transition-colors flex items-center justify-center z-20"
              aria-label="Next"
            >
              →
            </button>
          )}

          {/* Caption */}
          {(current.caption || current.alt) && (
            <div
              className="absolute bottom-24 md:bottom-28 left-0 right-0 text-center font-mono text-xs uppercase tracking-widest text-[var(--paper)]/70 z-20 pointer-events-none"
            >
              {current.caption || current.alt}
            </div>
          )}

          {/* Toolbar */}
          <div
            className="absolute bottom-5 md:bottom-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2 py-1.5 rounded-full bg-[var(--paper)]/10 border border-[var(--paper)]/20 backdrop-blur-md text-[var(--paper)]"
            onClick={(e) => e.stopPropagation()}
          >
            <ToolBtn onClick={() => zoomBy(1 / 1.25)} label="Zoom out" title="缩小 (−)">
              <span className="text-lg leading-none">−</span>
            </ToolBtn>
            <span className="font-mono text-[10px] tracking-widest tabular-nums px-2 min-w-[3.5rem] text-center opacity-80">
              {Math.round(scale * 100)}%
            </span>
            <ToolBtn onClick={() => zoomBy(1.25)} label="Zoom in" title="放大 (+)">
              <span className="text-lg leading-none">+</span>
            </ToolBtn>
            <span className="w-px h-5 bg-[var(--paper)]/20 mx-1" />
            <ToolBtn onClick={() => rotateBy(-90)} label="Rotate left" title="左转 90°">
              <RotateIcon dir="left" />
            </ToolBtn>
            <ToolBtn onClick={() => rotateBy(90)} label="Rotate right" title="右转 90° (R)">
              <RotateIcon dir="right" />
            </ToolBtn>
            <span className="w-px h-5 bg-[var(--paper)]/20 mx-1" />
            <ToolBtn onClick={reset} label="Reset" title="重置 (0)">
              <span className="font-mono text-[10px] uppercase tracking-widest px-1">
                Reset
              </span>
            </ToolBtn>
          </div>
        </div>
      )}
    </LightboxContext.Provider>
  );
}

function ToolBtn({
  onClick,
  label,
  title,
  children,
}: {
  onClick: () => void;
  label: string;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={title || label}
      className="min-w-9 h-9 px-2 rounded-full hover:bg-[var(--paper)]/15 active:bg-[var(--paper)]/25 transition-colors flex items-center justify-center"
    >
      {children}
    </button>
  );
}

function RotateIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={dir === "left" ? { transform: "scaleX(-1)" } : undefined}
    >
      <path d="M3 8a5 5 0 1 0 1.5-3.5" />
      <path d="M3 2v3h3" />
    </svg>
  );
}
