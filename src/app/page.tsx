import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const categories = await prisma.category.findMany({
    include: {
      _count: { select: { materials: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <h1 className="text-4xl font-bold text-gray-900 tracking-tight">
            MaterialLab
          </h1>
          <p className="mt-2 text-lg text-gray-500">
            材料数据库 · Material Database
          </p>
        </div>
      </header>

      {/* Category Grid */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold text-gray-800">材料分类</h2>
          <Link
            href="/admin"
            className="text-sm px-4 py-2 rounded-lg bg-gray-900 text-white hover:bg-gray-700 transition-colors"
          >
            管理后台
          </Link>
        </div>

        {categories.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <p className="text-xl">暂无分类数据</p>
            <p className="mt-2">请先通过管理后台或数据迁移导入数据</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.id}`}
                className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm hover:shadow-lg transition-all duration-300"
              >
                <div
                  className="h-32"
                  style={{
                    background: cat.texture || cat.bgColor || "#e5e7eb",
                  }}
                />
                <div className="p-6">
                  <div className="flex items-baseline gap-3">
                    <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                      {cat.nameZh}
                    </h3>
                    <span className="text-sm text-gray-400 font-mono">
                      {cat.name}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-gray-500 line-clamp-2">
                    {cat.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-xs text-gray-400">
                      {cat._count.materials} 种材料
                    </span>
                    <span className="text-sm text-blue-500 group-hover:translate-x-1 transition-transform">
                      查看 →
                    </span>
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
