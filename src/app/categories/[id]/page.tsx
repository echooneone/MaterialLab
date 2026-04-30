import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function CategoryPage({ params }: Props) {
  const { id } = await params;

  const category = await prisma.category.findUnique({
    where: { id },
    include: {
      materials: {
        include: { images: { take: 1 } },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!category) return notFound();

  return (
    <main>
      {/* ============ Hero ============ */}
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 pt-12 pb-16 md:pt-16 md:pb-20">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-3 text-xs font-mono uppercase tracking-widest text-[var(--ink-faint)] mb-12">
            <Link href="/" className="hover:text-[var(--ink)] transition-colors">
              首页 / Index
            </Link>
            <span>/</span>
            <span className="text-[var(--ink-soft)]">{category.nameZh}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-end">
            {/* Title block */}
            <div className="lg:col-span-7">
              <span className="eyebrow">分类 / Category · {category.name}</span>
              <h1 className="mt-5 font-serif text-[clamp(3rem,7vw,6rem)] leading-[0.95] tracking-tight text-[var(--ink)]">
                {category.nameZh}
              </h1>
              {category.description && (
                <p className="mt-6 text-lg text-[var(--ink-soft)] leading-relaxed max-w-xl">
                  {category.description}
                </p>
              )}
              {category.descriptionEn && (
                <p className="mt-3 text-sm italic text-[var(--ink-faint)] leading-relaxed max-w-xl font-serif">
                  {category.descriptionEn}
                </p>
              )}
            </div>

            {/* Texture swatch */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] aspect-[4/3] grain">
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      category.texture ||
                      "var(--paper-deep)",
                  }}
                />
                {category.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={category.image}
                    alt={category.nameZh}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                )}
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-[var(--ink)] font-mono text-[11px] uppercase tracking-widest">
                  <span className="bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
                    样本 / {category.name}
                  </span>
                  <span className="bg-[var(--paper)]/85 backdrop-blur-sm px-2 py-1 rounded-sm">
                    {category.materials.length} pcs
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ Materials List ============ */}
      <section>
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 py-16 md:py-20">
          <header className="flex items-baseline justify-between mb-12">
            <span className="eyebrow">材料索引 / Materials Index</span>
            <span className="font-mono text-xs text-[var(--ink-faint)]">
              {String(category.materials.length).padStart(2, "0")} entries
            </span>
          </header>

          {category.materials.length === 0 ? (
            <div className="border border-dashed border-[var(--line-strong)] rounded-[var(--radius-md)] py-24 text-center">
              <p className="font-serif text-3xl text-[var(--ink)]">
                该分类下暂无材料
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12">
              {category.materials.map((mat, idx) => (
                <li key={mat.id}>
                  <Link href={`/materials/${mat.id}`} className="group block">
                    <div className="relative overflow-hidden rounded-[var(--radius-md)] border border-[var(--line)] aspect-square grain transition-all duration-700 group-hover:border-[var(--line-strong)]">
                      <div
                        className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        style={{
                          background:
                            mat.textureGradient ||
                            "var(--paper-deep)",
                        }}
                      />
                      {mat.images[0] && (
                        <img
                          src={mat.images[0].path}
                          alt={mat.nameZh}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                        />
                      )}
                      <span className="absolute top-3 left-3 font-mono text-[10px] tracking-widest uppercase text-[var(--ink)] bg-[var(--paper)]/85 backdrop-blur-sm px-1.5 py-0.5 rounded-sm">
                        {String(idx + 1).padStart(3, "0")}
                      </span>
                    </div>
                    <div className="mt-4">
                      <h3 className="font-serif text-xl text-[var(--ink)] leading-tight truncate">
                        {mat.nameZh}
                      </h3>
                      <p className="mt-1 font-mono text-[11px] tracking-widest uppercase text-[var(--ink-faint)] truncate">
                        {mat.name}
                      </p>
                      {mat.description && (
                        <p className="mt-2 text-sm text-[var(--ink-soft)] leading-relaxed line-clamp-2">
                          {mat.description}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
