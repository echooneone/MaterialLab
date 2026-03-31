import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// GET /api/materials - 获取所有材料（支持分类过滤）
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search");

    const where: Record<string, unknown> = {};
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { nameZh: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const materials = await prisma.material.findMany({
      where,
      include: {
        category: { select: { id: true, name: true, nameZh: true } },
        images: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    });

    // 解析 JSON 字段
    const result = materials.map((m) => ({
      ...m,
      characteristics: JSON.parse(m.characteristics),
      technicalParameters: JSON.parse(m.technicalParameters),
      customProcessSections: JSON.parse(m.customProcessSections),
      applicationScenarios: JSON.parse(m.applicationScenarios),
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("获取材料失败:", error);
    return NextResponse.json({ error: "获取材料失败" }, { status: 500 });
  }
}

// POST /api/materials - 创建材料
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const material = await prisma.material.create({
      data: {
        name: body.name,
        nameZh: body.nameZh,
        categoryId: body.categoryId,
        description: body.description || "",
        descriptionEn: body.descriptionEn || "",
        bgColor: body.bgColor || "#ffffff",
        textureGradient: body.textureGradient || "",
        inStock: body.inStock ?? true,
        characteristics: JSON.stringify(body.characteristics || {}),
        technicalParameters: JSON.stringify(body.technicalParameters || {}),
        customProcessSections: JSON.stringify(body.customProcessSections || []),
        applicationScenarios: JSON.stringify(body.applicationScenarios || []),
        images: body.images
          ? {
              create: body.images.map((path: string) => ({ path })),
            }
          : undefined,
      },
      include: { images: true, category: true },
    });

    return NextResponse.json(material, { status: 201 });
  } catch (error) {
    console.error("创建材料失败:", error);
    return NextResponse.json({ error: "创建材料失败" }, { status: 500 });
  }
}
