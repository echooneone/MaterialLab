import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import type {
  CharacteristicItem,
  TechnicalParameterItem,
  ProcessSection,
  ProcessContent,
  ApplicationScenario,
} from "@/types";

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

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div
        className="relative h-56 md:h-72"
        style={{
          background:
            material.textureGradient || material.bgColor || "#6b7280",
        }}
      >
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative max-w-7xl mx-auto px-6 h-full flex flex-col justify-end pb-8">
          <Link
            href={`/categories/${material.categoryId}`}
            className="text-white/70 hover:text-white text-sm mb-4 transition-colors"
          >
            ← {material.category?.nameZh || "返回"}
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-white">
            {material.nameZh}
            <span className="ml-3 text-lg font-normal text-white/60 font-mono">
              {material.name}
            </span>
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10 space-y-12">
        {/* Description */}
        <section>
          <p className="text-gray-700 leading-relaxed max-w-3xl">
            {material.description}
          </p>
          {material.descriptionEn && (
            <p className="mt-3 text-gray-400 text-sm leading-relaxed max-w-3xl">
              {material.descriptionEn}
            </p>
          )}
        </section>

        {/* Images */}
        {material.images.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              材料图片
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {material.images.map((img) => (
                <div
                  key={img.id}
                  className="rounded-lg overflow-hidden border border-gray-200"
                >
                  <img
                    src={img.path}
                    alt={material.nameZh}
                    className="w-full h-48 object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Characteristics */}
        {characteristics.items && characteristics.items.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              材料特性
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {characteristics.items.map((item: CharacteristicItem) => (
                <div
                  key={item.key || item.title}
                  className="p-4 bg-white rounded-lg border border-gray-200"
                >
                  <h4 className="font-medium text-gray-900">{item.title}</h4>
                  <p className="text-sm text-gray-500 mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Technical Parameters */}
        {technicalParameters.items &&
          technicalParameters.items.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold text-gray-800 mb-4">
                技术参数
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border border-gray-200 rounded-lg overflow-hidden">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-700">
                        参数
                      </th>
                      <th className="text-left px-4 py-3 font-medium text-gray-700">
                        数值
                      </th>
                      <th className="text-left px-4 py-3 font-medium text-gray-700">
                        单位
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {technicalParameters.items.map(
                      (item: TechnicalParameterItem) => (
                        <tr
                          key={item.key || item.title}
                          className="border-t border-gray-100"
                        >
                          <td className="px-4 py-3 text-gray-900">
                            {item.title}
                          </td>
                          <td className="px-4 py-3 text-gray-600">
                            {item.value}
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {item.unit || "-"}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

        {/* Process Sections */}
        {customProcessSections.length > 0 && (
          <section>
            {customProcessSections.map((sec: ProcessSection) => (
              <div key={sec.id} className="mb-8">
                <h2 className="text-xl font-semibold text-gray-800 mb-4">
                  {sec.title}
                </h2>
                <div className="space-y-4">
                  {sec.content.map((block: ProcessContent, i: number) => (
                    <div
                      key={i}
                      className="p-4 bg-white rounded-lg border border-gray-200"
                    >
                      <h4 className="font-medium text-gray-900 mb-2">
                        {block.title}
                      </h4>
                      {block.content.map((text: string, j: number) => (
                        <p
                          key={j}
                          className="text-sm text-gray-600 whitespace-pre-line"
                        >
                          {text}
                        </p>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Application Scenarios */}
        {applicationScenarios.length > 0 && (
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              应用场景
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {applicationScenarios.map(
                (scenario: ApplicationScenario, i: number) => (
                  <div
                    key={i}
                    className="p-4 bg-white rounded-lg border border-gray-200"
                  >
                    <h4 className="font-medium text-gray-900">
                      {scenario.category}
                    </h4>
                    <p className="text-sm text-gray-500 mt-1">
                      {scenario.description}
                    </p>
                  </div>
                )
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
