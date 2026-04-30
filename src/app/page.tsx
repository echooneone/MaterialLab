import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Reveal } from "@/components/Reveal";
import { SearchPalette } from "@/components/SearchPalette";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { materials: true } } },
    orderBy: { createdAt: "asc" },
  });

  const totalMaterials = categories.reduce(
    (sum, c) => sum + c._count.materials,
    0
  );

  const latest = await prisma.material.findFirst({
    orderBy: { updatedAt: "desc" },
    select: { updatedAt: true },
  });
  const lastUpdated = latest?.updatedAt;
  const lastUpdatedLabel = lastUpdated
    ? `更新 · ${lastUpdated.getFullYear()}.${String(
        lastUpdated.getMonth() + 1
      ).padStart(2, "0")}.${String(lastUpdated.getDate()).padStart(2, "0")}`
    : "尚未更新";

  return (
    <main>
      {/* ============ Editorial Hero — Full viewport ============ */}
      <section className="relative overflow-hidden h-[calc(100svh-3.5rem)] min-h-[600px] flex flex-col snap-section">
        {/* Soft duotone backdrop */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 70% at 80% 0%, rgba(184,83,58,0.08) 0%, transparent 55%), radial-gradient(90% 60% at 0% 100%, rgba(26,25,22,0.06) 0%, transparent 60%)",
          }}
        />

        {/* Editorial decorative marks */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 hidden min-[1700px]:block"
        >
          {/* Crosshair · top-left */}
          <svg
            className="absolute top-[6.5rem] left-6 md:left-10 w-6 h-6 text-[var(--ink-faint)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          >
            <line x1="12" y1="0" x2="12" y2="24" />
            <line x1="0" y1="12" x2="24" y2="12" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>

          {/* Crosshair · bottom-right */}
          <svg
            className="absolute bottom-24 right-6 md:right-10 w-6 h-6 text-[var(--ink-faint)]"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.75"
          >
            <line x1="12" y1="0" x2="12" y2="24" />
            <line x1="0" y1="12" x2="24" y2="12" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>

          {/* Vertical caption · right edge */}
          <div className="absolute right-6 top-1/2 -translate-y-1/2 origin-center rotate-90 font-mono text-[10px] tracking-[0.4em] uppercase text-[var(--ink-faint)] whitespace-nowrap">
            Specimen · 样品 · No. 001 — 0{Math.max(categories.length, 1)}
          </div>

          {/* Soft accent disc · top-right */}
          <div
            className="absolute -top-24 -right-24 w-[28rem] h-[28rem] rounded-full opacity-[0.18] blur-3xl"
            style={{
              background:
                "radial-gradient(closest-side, rgba(184,83,58,0.55), transparent 70%)",
            }}
          />

          {/* Color bars · bottom-left (printer registration) */}
          <div className="absolute bottom-24 left-6 md:left-10 flex gap-1.5">
            <span className="block w-2 h-6 bg-[var(--accent)] opacity-70" />
            <span className="block w-2 h-6 bg-[var(--ink)] opacity-70" />
            <span className="block w-2 h-6 bg-[var(--ink-soft)] opacity-50" />
            <span className="block w-2 h-6 bg-[var(--paper-deep)]" />
          </div>
        </div>

        {/* Grain wash */}
        <div aria-hidden className="absolute inset-0 grain opacity-50" />

        {/* Top meta bar */}
        <Reveal as="div" once={false} delay={1} className="relative z-10 max-w-[1280px] w-full mx-auto px-6 md:px-10 pt-8 md:pt-10 shrink-0">
          <div className="flex items-center gap-4">
            <span className="eyebrow">Vol. 01 — Material Index</span>
            <span className="hairline flex-1" />
            <span
              className="eyebrow"
              title={
                lastUpdated
                  ? `最后更新：${lastUpdated.toLocaleString("zh-CN")}`
                  : undefined
              }
            >
              {lastUpdatedLabel}
            </span>
          </div>
        </Reveal>

        {/* Center stage */}
        <div className="relative z-10 flex-1 min-h-0 flex items-center">
          <div className="max-w-[1280px] w-full mx-auto px-6 md:px-10 py-8 md:py-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
              {/* Title */}
              <div className="lg:col-span-8">
                <Reveal as="p" once={false} delay={2} className="font-mono text-[11px] tracking-[0.3em] uppercase text-[var(--accent)] mb-5">
                  Material · Lab · 物 / 质
                </Reveal>
                <Reveal as="h1" once={false} delay={3} className="font-serif text-[clamp(3rem,8.5vw,8rem)] leading-[1.05] tracking-[-0.02em] text-[var(--ink)] [&>span]:leading-[1.05]">
                  <span className="block">一份关于</span>
                  <span className="block">
                    <span className="italic text-[var(--accent)]">材料</span>
                    <span className="text-[var(--ink-faint)]">.</span>
                    <span className="font-serif italic">的</span>
                  </span>
                  <span className="block">
                    样本册
                    <span className="text-[var(--ink-faint)]">。</span>
                  </span>
                </Reveal>
                <Reveal as="p" once={false} delay={4} className="mt-6 font-mono text-[11px] md:text-xs tracking-[0.28em] uppercase text-[var(--ink-faint)]">
                  An editorial archive of materials, textures &amp; processes.
                </Reveal>
              </div>

              {/* Right stats / abstract */}
              <Reveal as="div" once={false} delay={5} className="lg:col-span-4 lg:pl-10 lg:border-l lg:border-[var(--line)] lg:pt-2">
                <div className="mb-6">
                  <SearchPalette />
                </div>
                <p className="text-sm md:text-base text-[var(--ink-soft)] leading-relaxed">
                  收录{" "}
                  <span className="font-serif italic text-[var(--ink)] text-xl">
                    {categories.length}
                  </span>{" "}
                  个分类、共{" "}
                  <span className="font-serif italic text-[var(--ink)] text-xl">
                    {totalMaterials}
                  </span>{" "}
                  种材料的物理参数、纹理表现、加工工艺与典型应用场景。
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-[var(--line)] pt-5">
                  <div>
                    <dt className="eyebrow">分类 / Cat.</dt>
                    <dd className="font-serif text-4xl text-[var(--ink)] mt-1 tabular-nums">
                      {String(categories.length).padStart(2, "0")}
                    </dd>
                  </div>
                  <div>
                    <dt className="eyebrow">材料 / Mat.</dt>
                    <dd className="font-serif text-4xl text-[var(--ink)] mt-1 tabular-nums">
                      {String(totalMaterials).padStart(3, "0")}
                    </dd>
                  </div>
                </dl>
              </Reveal>
            </div>
          </div>
        </div>

        {/* Bottom strip — scroll cue */}
        <div className="relative z-10 max-w-[1280px] w-full mx-auto px-6 md:px-10 pb-6 md:pb-8 shrink-0 hero-rise hero-rise-5">
          <div className="flex items-end justify-between gap-6 border-t border-[var(--line)] pt-4">
            <a
              href="#categories"
              className="group inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.28em] uppercase text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
            >
              <span className="block w-10 h-px bg-current group-hover:w-16 transition-all duration-500" />
              Scroll · 浏览分类
              <span className="inline-block scroll-cue">
                ↓
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* ============ Categories Grid ============ */}
      <section id="categories" className="border-t border-[var(--line)] scroll-mt-16 snap-section">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 py-16 md:py-20">
          <Reveal as="header" once={false} className="flex items-baseline justify-between mb-12">
            <div className="flex items-baseline gap-4">
              <span className="eyebrow">02 — Categories</span>
            </div>
          </Reveal>

          {categories.length === 0 ? (
            <EmptyState
              title="样本册尚未收录任何材料"
              hint="请先通过管理后台或数据迁移导入数据"
            />
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12">
              {categories.map((cat, idx) => (
                <Reveal
                  as="li"
                  key={cat.id}
                  once={false}
                  delay={(((idx % 6) + 1) as 1 | 2 | 3 | 4 | 5 | 6)}
                >
                  <Link
                    href={`/categories/${cat.id}`}
                    className="group block"
                  >
                    {/* Texture swatch */}
                    <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] aspect-[5/4] grain transition-all duration-700 group-hover:border-[var(--line-strong)]">
                      <div
                        className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        style={{
                          background:
                            cat.texture || "var(--paper-deep)",
                        }}
                      />
                      {cat.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cat.image}
                          alt={cat.nameZh}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        />
                      )}
                      <span className="absolute top-4 left-4 font-mono text-[11px] tracking-widest uppercase text-[var(--ink)] bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="absolute bottom-4 right-4 font-mono text-[11px] tracking-widest uppercase text-[var(--ink)] bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
                        {cat._count.materials} pcs
                      </span>
                    </div>

                    {/* Caption */}
                    <div className="mt-5 flex items-baseline justify-between gap-4">
                      <div className="min-w-0">
                        <h3 className="font-serif text-2xl text-[var(--ink)] leading-tight truncate">
                          {cat.nameZh}
                        </h3>
                        <p className="mt-1 font-mono text-[11px] tracking-widest uppercase text-[var(--ink-faint)] truncate">
                          {cat.name}
                        </p>
                      </div>
                      <span className="shrink-0 relative inline-block overflow-hidden h-[1.1em] font-mono text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)] group-hover:text-[var(--ink)] transition-colors duration-500">
                        <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                          Browse
                        </span>
                        <span className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
                          Enter
                        </span>
                      </span>
                    </div>
                    {cat.description && (
                      <p className="mt-2 text-sm text-[var(--ink-soft)] leading-relaxed line-clamp-2">
                        {cat.description}
                      </p>
                    )}
                  </Link>
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

function EmptyState({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="border border-dashed border-[var(--line-strong)] rounded-[var(--radius-md)] py-24 px-6 text-center">
      <p className="font-serif text-3xl text-[var(--ink)]">{title}</p>
      <p className="mt-3 text-sm text-[var(--ink-soft)]">{hint}</p>
    </div>
  );
}
