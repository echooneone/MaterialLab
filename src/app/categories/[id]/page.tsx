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
    <main className="min-h-screen bg-gray-50">
      {/* Hero Banner */}
      <div
        className="relative h-48 md:h-64"
        style={{ background: category.texture || category.bgColor || "#6b7280" }}
      >
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative max-w-7xl mx-auto px-6 h-full flex flex-col justify-end pb-8">
          <Link
            href="/"
            className="text-white/70 hover:text-white text-sm mb-4 transition-colors"
          >
            ← 返回首页
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            {category.nameZh}
            <span className="ml-3 text-lg font-normal text-white/60 font-mono">
              {category.name}
            </span>
          </h1>
          <p className="mt-2 text-white/80 max-w-2xl line-clamp-2">
            {category.description}
          </p>
        </div>
      </div>

      {/* Materials Grid */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">
          材料列表（{category.materials.length}）
        </h2>

        {category.materials.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <p>该分类下暂无材料</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {category.materials.map((mat) => (
              <Link
                key={mat.id}
                href={`/materials/${mat.id}`}
                className="group rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all"
              >
                {/* Thumbnail */}
                <div
                  className="h-40 flex items-center justify-center"
                  style={{
                    background: mat.textureGradient || mat.bgColor || "#f3f4f6",
                  }}
                >
                  {mat.images[0] && (
                    <img
                      src={mat.images[0].path}
                      alt={mat.nameZh}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {mat.nameZh}
                  </h3>
                  <span className="text-xs text-gray-400 font-mono">
                    {mat.name}
                  </span>
                  <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                    {mat.description}
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    {mat.inStock ? (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-700">
                        有库存
                      </span>
                    ) : (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                        缺货
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
