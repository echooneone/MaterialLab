"use client";

import { useLightbox } from "./Lightbox";

type Image = { id: string; path: string };

export function PlateGallery({
  images,
  alt,
}: {
  images: Image[];
  alt: string;
}) {
  const { open } = useLightbox();

  const items = images.map((img, i) => ({
    src: img.path,
    alt,
    caption: `${alt} · Pl. ${String(i + 1).padStart(2, "0")}`,
  }));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {images.map((img, i) => (
        <button
          key={img.id}
          type="button"
          onClick={() => open(items, i)}
          className="group relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] aspect-[4/5] grain text-left transition-all duration-700 hover:border-[var(--line-strong)] cursor-zoom-in"
          aria-label={`查看大图 ${i + 1}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.path}
            alt={alt}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
          <span className="absolute bottom-3 left-3 font-mono text-[10px] tracking-widest uppercase text-[var(--ink)] bg-[var(--paper)]/85 backdrop-blur-sm px-1.5 py-0.5 rounded-sm">
            Pl. {String(i + 1).padStart(2, "0")}
          </span>
          <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-[var(--paper)]/85 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-500">
            <svg
              width="14"
              height="14"
              viewBox="0 0 14 14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <circle cx="6" cy="6" r="4.5" />
              <path d="M9.5 9.5L13 13M6 4v4M4 6h4" />
            </svg>
          </span>
        </button>
      ))}
    </div>
  );
}

export function HeroImageZoom({
  src,
  alt,
  fallbackBg,
  caption,
  imageCount,
  allImages,
}: {
  src?: string;
  alt: string;
  fallbackBg?: string;
  caption: string;
  imageCount: number;
  allImages?: { id: string; path: string }[];
}) {
  const { open } = useLightbox();

  const handleOpen = () => {
    if (!src && (!allImages || allImages.length === 0)) return;
    const items = allImages?.length
      ? allImages.map((img, i) => ({
          src: img.path,
          alt,
          caption: `${alt} · Pl. ${String(i + 1).padStart(2, "0")}`,
        }))
      : [{ src: src!, alt, caption: alt }];
    open(items, 0);
  };

  const clickable = !!(src || (allImages && allImages.length > 0));

  return (
    <button
      type="button"
      onClick={handleOpen}
      disabled={!clickable}
      className={`relative w-full overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] aspect-[4/5] grain text-left ${
        clickable
          ? "cursor-zoom-in transition-all duration-500 hover:border-[var(--line-strong)] hover:shadow-[var(--shadow-hover)]"
          : "cursor-default"
      }`}
    >
      <div
        className="absolute inset-0"
        style={{
          background: fallbackBg || "var(--paper-deep)",
        }}
      />
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-[var(--ink)] font-mono text-[11px] uppercase tracking-widest">
        <span className="bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
          {caption}
        </span>
        <span className="bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
          {imageCount || "—"} imgs
        </span>
      </div>
    </button>
  );
}
