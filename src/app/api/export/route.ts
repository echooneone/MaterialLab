import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// GET /api/export - 导出所有数据
export async function GET() {
  try {
    const categories = await prisma.category.findMany({ orderBy: { createdAt: "asc" } });
    const materials = await prisma.material.findMany({
      include: { images: true },
      orderBy: { createdAt: "asc" },
    });

    const result = materials.map((m) => ({
      ...m,
      characteristics: JSON.parse(m.characteristics),
      technicalParameters: JSON.parse(m.technicalParameters),
      customProcessSections: JSON.parse(m.customProcessSections),
      applicationScenarios: JSON.parse(m.applicationScenarios),
    }));

    return NextResponse.json({
      categories,
      materials: result,
      exportTime: new Date().toISOString(),
    });
  } catch (error) {
    console.error("导出失败:", error);
    return NextResponse.json({ error: "导出数据失败" }, { status: 500 });
  }
}

// POST /api/export - 导入数据
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { categories, materials } = body;

    if (!categories && !materials) {
      return NextResponse.json({ error: "没有有效的数据" }, { status: 400 });
    }

    let importedCategories = 0;
    let importedMaterials = 0;

    if (categories && Array.isArray(categories)) {
      for (const cat of categories) {
        await prisma.category.upsert({
          where: { name: cat.name },
          create: {
            name: cat.name,
            nameZh: cat.nameZh || "",
            description: cat.description || "",
            descriptionEn: cat.descriptionEn || "",
            bgColor: cat.bgColor || "#ffffff",
            texture: cat.texture || "",
            image: cat.image || "",
          },
          update: {
            nameZh: cat.nameZh || "",
            description: cat.description || "",
            descriptionEn: cat.descriptionEn || "",
            bgColor: cat.bgColor || "#ffffff",
            texture: cat.texture || "",
            image: cat.image || "",
          },
        });
        importedCategories++;
      }
    }

    if (materials && Array.isArray(materials)) {
      for (const mat of materials) {
        // 查找分类
        const category = await prisma.category.findFirst({
          where: { OR: [{ name: mat.category }, { id: mat.categoryId }] },
        });
        if (!category) continue;

        const upserted = await prisma.material.upsert({
          where: { name: mat.name },
          create: {
            name: mat.name,
            nameZh: mat.nameZh || "",
            categoryId: category.id,
            description: mat.description || "",
            descriptionEn: mat.descriptionEn || "",
            bgColor: mat.bgColor || "#ffffff",
            textureGradient: mat.textureGradient || "",
            inStock: mat.inStock ?? true,
            characteristics: JSON.stringify(mat.characteristics || {}),
            technicalParameters: JSON.stringify(mat.technicalParameters || {}),
            customProcessSections: JSON.stringify(mat.customProcessSections || []),
            applicationScenarios: JSON.stringify(mat.applicationScenarios || []),
          },
          update: {
            nameZh: mat.nameZh || "",
            categoryId: category.id,
            description: mat.description || "",
            descriptionEn: mat.descriptionEn || "",
            bgColor: mat.bgColor || "#ffffff",
            textureGradient: mat.textureGradient || "",
            inStock: mat.inStock ?? true,
            characteristics: JSON.stringify(mat.characteristics || {}),
            technicalParameters: JSON.stringify(mat.technicalParameters || {}),
            customProcessSections: JSON.stringify(mat.customProcessSections || []),
            applicationScenarios: JSON.stringify(mat.applicationScenarios || []),
          },
        });

        // 更新图片
        if (mat.images && Array.isArray(mat.images)) {
          await prisma.materialImage.deleteMany({ where: { materialId: upserted.id } });
          const imagePaths = mat.images.map((img: string | { path: string }) =>
            typeof img === "string" ? img : img.path
          );
          await prisma.materialImage.createMany({
            data: imagePaths.map((p: string) => ({ path: p, materialId: upserted.id })),
          });
        }

        importedMaterials++;
      }
    }

    return NextResponse.json({
      message: "导入成功",
      imported: { categories: importedCategories, materials: importedMaterials },
    });
  } catch (error) {
    console.error("导入失败:", error);
    return NextResponse.json({ error: "导入数据失败" }, { status: 500 });
  }
}
