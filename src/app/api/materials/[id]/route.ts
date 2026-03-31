import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

type RouteParams = { params: Promise<{ id: string }> };

// GET /api/materials/[id]
export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    const material = await prisma.material.findUnique({
      where: { id },
      include: {
        category: true,
        images: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!material) {
      return NextResponse.json({ error: "材料不存在" }, { status: 404 });
    }

    return NextResponse.json({
      ...material,
      characteristics: JSON.parse(material.characteristics),
      technicalParameters: JSON.parse(material.technicalParameters),
      customProcessSections: JSON.parse(material.customProcessSections),
      applicationScenarios: JSON.parse(material.applicationScenarios),
    });
  } catch (error) {
    console.error("获取材料失败:", error);
    return NextResponse.json({ error: "获取材料失败" }, { status: 500 });
  }
}

// PUT /api/materials/[id]
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.nameZh !== undefined) data.nameZh = body.nameZh;
    if (body.categoryId !== undefined) data.categoryId = body.categoryId;
    if (body.description !== undefined) data.description = body.description;
    if (body.descriptionEn !== undefined) data.descriptionEn = body.descriptionEn;
    if (body.bgColor !== undefined) data.bgColor = body.bgColor;
    if (body.textureGradient !== undefined) data.textureGradient = body.textureGradient;
    if (body.inStock !== undefined) data.inStock = body.inStock;
    if (body.characteristics !== undefined) data.characteristics = JSON.stringify(body.characteristics);
    if (body.technicalParameters !== undefined) data.technicalParameters = JSON.stringify(body.technicalParameters);
    if (body.customProcessSections !== undefined) data.customProcessSections = JSON.stringify(body.customProcessSections);
    if (body.applicationScenarios !== undefined) data.applicationScenarios = JSON.stringify(body.applicationScenarios);

    // 更新图片列表（如果提供）
    if (body.images) {
      await prisma.materialImage.deleteMany({ where: { materialId: id } });
      await prisma.materialImage.createMany({
        data: body.images.map((path: string) => ({ path, materialId: id })),
      });
    }

    const material = await prisma.material.update({
      where: { id },
      data,
      include: { images: true, category: true },
    });

    return NextResponse.json({
      ...material,
      characteristics: JSON.parse(material.characteristics),
      technicalParameters: JSON.parse(material.technicalParameters),
      customProcessSections: JSON.parse(material.customProcessSections),
      applicationScenarios: JSON.parse(material.applicationScenarios),
    });
  } catch (error) {
    console.error("更新材料失败:", error);
    return NextResponse.json({ error: "更新材料失败" }, { status: 500 });
  }
}

// DELETE /api/materials/[id]
export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  try {
    await prisma.material.delete({ where: { id } });
    return NextResponse.json({ message: "删除成功" });
  } catch (error) {
    console.error("删除材料失败:", error);
    return NextResponse.json({ error: "删除材料失败" }, { status: 500 });
  }
}
