import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { PlateGallery, HeroImageZoom } from "@/components/PlateGallery";
import type {
  CharacteristicItem,
  TechnicalParameterItem,
  ProcessSection,
  ProcessContent,
  ApplicationScenario,
} from "@/types";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function MaterialPage({ params }: Props) {
  const { id } = await params;

  const material = await prisma.material.findUnique({
    where: { id },
    include: { category: true, images: { orderBy: { createdAt: "asc" } } },
  });

  if (!material) return notFound();

  const characteristics = JSON.parse(material.characteristics) as {
    items?: CharacteristicItem[];
  };
  const technicalParameters = JSON.parse(material.technicalParameters) as {
    items?: TechnicalParameterItem[];
  };
  const customProcessSections = JSON.parse(
    material.customProcessSections
  ) as ProcessSection[];
  const applicationScenarios = JSON.parse(
    material.applicationScenarios
  ) as ApplicationScenario[];

  // Build sections list (Chinese primary + English eyebrow)
  const sections: { num: string; titleZh: string; titleEn: string }[] = [];
  if (material.images.length > 0)
    sections.push({ num: "01", titleZh: "材料图版", titleEn: "Plates" });
  if (characteristics.items && characteristics.items.length > 0)
    sections.push({
      num: String(sections.length + 1).padStart(2, "0"),
      titleZh: "材料特性",
      titleEn: "Characteristics",
    });
  if (technicalParameters.items && technicalParameters.items.length > 0)
    sections.push({
      num: String(sections.length + 1).padStart(2, "0"),
      titleZh: "技术参数",
      titleEn: "Specifications",
    });
  customProcessSections.forEach((sec) =>
    sections.push({
      num: String(sections.length + 1).padStart(2, "0"),
      titleZh: sec.title,
      titleEn: sec.titleEn || sec.title,
    })
  );
  if (applicationScenarios.length > 0)
    sections.push({
      num: String(sections.length + 1).padStart(2, "0"),
      titleZh: "应用场景",
      titleEn: "Applications",
    });

  let sectionIdx = 0;
  const nextNum = () => String(++sectionIdx).padStart(2, "0");

  return (
    <main>
      {/* ============ Hero ============ */}
      <section className="relative border-b border-[var(--line)]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 pt-12 pb-16 md:pt-16 md:pb-20">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest text-[var(--ink-faint)] mb-12 flex-wrap">
            <Link
              href="/"
              className="hover:text-[var(--ink)] transition-colors"
            >
              首页 / Index
            </Link>
            <span>/</span>
            <Link
              href={`/categories/${material.categoryId}`}
              className="hover:text-[var(--ink)] transition-colors"
            >
              {material.category?.nameZh}
            </Link>
            <span>/</span>
            <span className="text-[var(--ink-soft)]">{material.nameZh}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
            {/* Title + meta */}
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="eyebrow">
                  {material.category?.nameZh} · {material.category?.name}
                </span>
              </div>
              <h1 className="mt-5 font-serif text-[clamp(3rem,7vw,6rem)] leading-[0.95] tracking-tight text-[var(--ink)]">
                {material.nameZh}
              </h1>
              <p className="mt-4 font-mono text-sm uppercase tracking-[0.2em] text-[var(--ink-faint)]">
                {material.name}
              </p>

              {material.description && (
                <p className="mt-8 text-lg text-[var(--ink-soft)] leading-relaxed max-w-xl">
                  {material.description}
                </p>
              )}
              {material.descriptionEn && (
                <p className="mt-4 text-base italic text-[var(--ink-faint)] leading-relaxed max-w-xl font-serif">
                  {material.descriptionEn}
                </p>
              )}
            </div>

            {/* Texture / hero image */}
            <div className="lg:col-span-5">
              <HeroImageZoom
                src={material.images[0]?.path}
                alt={material.nameZh}
                fallbackBg={
                  material.textureGradient || undefined
                }
                caption="Plate · 001"
                imageCount={material.images.length}
                allImages={material.images.map((i) => ({
                  id: i.id,
                  path: i.path,
                }))}
              />
            </div>
          </div>

          {/* TOC */}
          {sections.length > 1 && (
            <div className="mt-16 pt-8 border-t border-[var(--line)]">
              <ul className="flex flex-wrap gap-x-8 gap-y-3">
                {sections.map((s) => (
                  <li
                    key={s.num + s.titleEn}
                    className="flex items-baseline gap-2 text-sm"
                  >
                    <span className="font-mono text-[11px] tracking-widest text-[var(--ink-faint)]">
                      {s.num}
                    </span>
                    <a
                      href={`#sec-${slugify(s.titleEn)}`}
                      className="text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors relative after:content-[''] after:absolute after:left-0 after:-bottom-0.5 after:h-px after:w-0 after:bg-current after:transition-all after:duration-500 hover:after:w-full"
                    >
                      {s.titleZh}
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
                        {s.titleEn}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* ============ Body ============ */}
      <div className="max-w-[1280px] mx-auto px-6 md:px-10 py-16 md:py-24 space-y-24 md:space-y-32">
        {/* Plates */}
        {material.images.length > 0 && (
          <Section num={nextNum()} titleEn="Plates" titleZh="材料图版">
            <PlateGallery
              images={material.images.map((i) => ({
                id: i.id,
                path: i.path,
              }))}
              alt={material.nameZh}
            />
          </Section>
        )}

        {/* Characteristics */}
        {characteristics.items && characteristics.items.length > 0 && (
          <Section
            num={nextNum()}
            titleEn="Characteristics"
            titleZh="材料特性"
          >
            <dl className="grid grid-cols-1 md:grid-cols-2 border-t border-[var(--line)]">
              {characteristics.items.map((item) => (
                <div
                  key={item.key || item.title}
                  className="border-b border-[var(--line)] md:[&:nth-child(odd)]:border-r py-6 px-1 md:px-6"
                >
                  <dt className="font-serif text-xl text-[var(--ink)]">
                    {item.title}
                    {item.titleEn && (
                      <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)] align-middle">
                        {item.titleEn}
                      </span>
                    )}
                  </dt>
                  <dd className="mt-2 text-sm text-[var(--ink-soft)] leading-relaxed">
                    {item.value}
                    {item.valueEn && (
                      <span className="block mt-1 font-serif italic text-xs text-[var(--ink-faint)]">
                        {item.valueEn}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>
        )}

        {/* Technical Parameters */}
        {technicalParameters.items && technicalParameters.items.length > 0 && (
          <Section
            num={nextNum()}
            titleEn="Specifications"
            titleZh="技术参数"
          >
            <div className="border-t border-b border-[var(--line)] overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)]">
                    <th className="text-left py-4 pr-6 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)] font-normal">
                      属性 / Property
                    </th>
                    <th className="text-left py-4 pr-6 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)] font-normal">
                      数值 / Value
                    </th>
                    <th className="text-left py-4 pr-6 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)] font-normal">
                      单位 / Unit
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {technicalParameters.items.map((item) => (
                    <tr
                      key={item.key || item.title}
                      className="border-b border-[var(--line)] last:border-b-0 hover:bg-[var(--surface-2)] transition-colors"
                    >
                      <td className="py-4 pr-6">
                        <span className="font-serif text-lg text-[var(--ink)]">
                          {item.title}
                        </span>
                        {item.titleEn && (
                          <span className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
                            {item.titleEn}
                          </span>
                        )}
                      </td>
                      <td className="py-4 pr-6 text-[var(--ink-soft)]">
                        <span className="font-serif text-lg italic text-[var(--ink)]">
                          {item.value}
                        </span>
                        {item.valueEn && (
                          <span className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
                            {item.valueEn}
                          </span>
                        )}
                      </td>
                      <td className="py-4 pr-6 font-mono text-xs uppercase tracking-wider text-[var(--ink-faint)]">
                        {item.unit || "—"}
                        {item.unitEn && item.unitEn !== item.unit && (
                          <span className="block text-[10px]">
                            {item.unitEn}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        )}

        {/* Process Sections */}
        {customProcessSections.map((sec: ProcessSection) => (
          <Section
            key={sec.id}
            num={nextNum()}
            titleEn={sec.titleEn || sec.title}
            titleZh={sec.title}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-10">
              {sec.content.map((block: ProcessContent, i: number) => (
                <article key={i}>
                  <h3 className="font-serif text-2xl text-[var(--ink)] leading-tight">
                    {block.title}
                  </h3>
                  {block.titleEn && (
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)]">
                      {block.titleEn}
                    </p>
                  )}
                  <div className="hairline mt-4 mb-5" />
                  <ProcessBlockContent block={block} />
                </article>
              ))}
            </div>
          </Section>
        ))}

        {/* Application Scenarios */}
        {applicationScenarios.length > 0 && (
          <Section num={nextNum()} titleEn="Applications" titleZh="应用场景">
            <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-8">
              {applicationScenarios.map(
                (scenario: ApplicationScenario, i: number) => (
                  <li key={i} className="card card-hover p-6">
                    <span className="font-mono text-[11px] tracking-widest uppercase text-[var(--accent)]">
                      App. {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3 className="mt-3 font-serif text-2xl text-[var(--ink)] leading-tight">
                      {scenario.category}
                    </h3>
                    {scenario.categoryEn && (
                      <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)]">
                        {scenario.categoryEn}
                      </p>
                    )}
                    <div className="hairline mt-4 mb-4" />
                    <p className="text-sm text-[var(--ink-soft)] leading-relaxed">
                      {scenario.description}
                    </p>
                    {scenario.descriptionEn && (
                      <p className="mt-2 font-serif italic text-xs text-[var(--ink-faint)] leading-relaxed">
                        {scenario.descriptionEn}
                      </p>
                    )}
                  </li>
                )
              )}
            </ul>
          </Section>
        )}

        {/* Back navigation */}
        <div className="pt-12 border-t border-[var(--line)] flex items-center justify-between">
          <Link
            href={`/categories/${material.categoryId}`}
            className="group inline-flex items-center gap-3 text-sm text-[var(--ink-soft)] hover:text-[var(--ink)] transition-colors"
          >
            <span className="inline-block group-hover:-translate-x-1 transition-transform duration-500">
              ←
            </span>
            <span>
              返回{" "}
              <span className="font-serif italic text-[var(--ink)]">
                {material.category?.nameZh}
              </span>
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-mono uppercase tracking-widest text-[var(--ink-faint)] hover:text-[var(--ink)] transition-colors"
          >
            Index ↗
          </Link>
        </div>
      </div>
    </main>
  );
}

function Section({
  num,
  titleEn,
  titleZh,
  children,
}: {
  num: string;
  titleEn: string;
  titleZh: string;
  children: React.ReactNode;
}) {
  return (
    <section id={`sec-${slugify(titleEn)}`} className="scroll-mt-24">
      <header className="mb-10 flex items-baseline gap-6">
        <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent)] tabular-nums">
          §{num}
        </span>
        <div className="flex-1">
          <span className="eyebrow">{titleEn}</span>
          <h2 className="mt-2 font-serif text-4xl md:text-5xl text-[var(--ink)] tracking-tight leading-[1]">
            {titleZh}
          </h2>
        </div>
      </header>
      {children}
    </section>
  );
}

/* ─────────────────── 工艺章节内容块渲染 ─────────────────── */

function ProcessBlockContent({ block }: { block: ProcessContent }) {
  const dt = block.displayType ?? "paragraph";
  const linesZh = block.content ?? [];
  const linesEn = block.contentEn ?? [];

  if (dt === "table") {
    const rowsZh = linesZh
      .map((l) => l.split("|").map((c) => c.trim()))
      .filter((r) => r.some((c) => c.length > 0));
    const rowsEn = linesEn
      .map((l) => l.split("|").map((c) => c.trim()))
      .filter((r) => r.some((c) => c.length > 0));
    if (rowsZh.length === 0 && rowsEn.length === 0) return null;
    const head = rowsZh[0] ?? rowsEn[0] ?? [];
    const headEn = rowsEn[0] ?? [];
    const bodyZh = rowsZh.slice(1);
    const bodyEn = rowsEn.slice(1);
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-[var(--line-strong)]">
              {head.map((h, i) => (
                <th
                  key={i}
                  className="text-left py-2 pr-4 font-serif text-[var(--ink)]"
                >
                  {h}
                  {headEn[i] && (
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
                      {headEn[i]}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyZh.map((row, i) => (
              <tr key={i} className="border-b border-[var(--line)]">
                {row.map((cell, j) => (
                  <td key={j} className="py-2 pr-4 align-top text-[var(--ink-soft)]">
                    {cell}
                    {bodyEn[i]?.[j] && (
                      <span className="block font-serif italic text-xs text-[var(--ink-faint)]">
                        {bodyEn[i][j]}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (dt === "list" || dt === "ordered") {
    const ListTag = dt === "ordered" ? "ol" : "ul";
    const cls =
      dt === "ordered"
        ? "list-decimal pl-5 space-y-2"
        : "list-disc pl-5 space-y-2";
    return (
      <ListTag className={`${cls} text-[var(--ink-soft)] leading-relaxed`}>
        {linesZh.map((text, j) => (
          <li key={j}>
            <span>{text}</span>
            {linesEn[j] && (
              <span className="block font-serif italic text-xs text-[var(--ink-faint)] mt-0.5">
                {linesEn[j]}
              </span>
            )}
          </li>
        ))}
      </ListTag>
    );
  }

  if (dt === "quote") {
    return (
      <blockquote className="border-l-2 border-[var(--accent)] pl-4 space-y-3">
        {linesZh.map((text, j) => (
          <div key={j}>
            <p className="font-serif text-lg text-[var(--ink)] italic leading-snug whitespace-pre-line">
              “{text}”
            </p>
            {linesEn[j] && (
              <p className="mt-1 font-mono text-xs uppercase tracking-widest text-[var(--ink-faint)] whitespace-pre-line">
                {linesEn[j]}
              </p>
            )}
          </div>
        ))}
      </blockquote>
    );
  }

  if (dt === "note") {
    return (
      <div className="border border-[var(--line-strong)] bg-[var(--surface-2)] rounded-[var(--radius-sm)] p-4 space-y-2">
        <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--accent)]">
          Note · 注
        </span>
        {linesZh.map((text, j) => (
          <div key={j}>
            <p className="text-sm text-[var(--ink)] whitespace-pre-line">{text}</p>
            {linesEn[j] && (
              <p className="mt-0.5 font-serif italic text-xs text-[var(--ink-faint)] whitespace-pre-line">
                {linesEn[j]}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  }

  // paragraph (default)
  return (
    <div className="space-y-4 text-[var(--ink-soft)] leading-relaxed">
      {linesZh.map((text, j) => (
        <div key={j}>
          <p className="whitespace-pre-line">{text}</p>
          {linesEn[j] && (
            <p className="mt-1 whitespace-pre-line font-serif italic text-xs text-[var(--ink-faint)]">
              {linesEn[j]}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
