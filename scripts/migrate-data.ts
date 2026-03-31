/**
 * 数据迁移脚本：从旧版 MaterialLab (JSON) 迁移到新版 (Prisma + SQLite)
 *
 * 用法：
 *   npx ts-node --compiler-options '{"module":"commonjs"}' scripts/migrate-data.ts
 *   或者
 *   npx tsx scripts/migrate-data.ts
 *
 * 需要将旧项目的 data/categories.json 和 data/materials.json 放到
 * 本项目 scripts/ 目录下（或修改下面的路径）
 */

import { PrismaClient } from "@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

// ====== 修改为旧数据文件路径 ======
const OLD_DATA_DIR = path.resolve(__dirname, "../../MaterialLab/data");
const OLD_UPLOADS_DIR = path.resolve(__dirname, "../../MaterialLab/uploads");
const NEW_UPLOADS_DIR = path.resolve(__dirname, "../public/uploads");

interface OldCategory {
  id: string;
  name: string;
  nameZh: string;
  description?: string;
  descriptionEn?: string;
  bgColor?: string;
  texture?: string;
  image?: string;
  materials?: unknown[];
  updatedAt?: string;
}

interface OldMaterial {
  id: string;
  name: string;
  nameZh: string;
  category: string; // 旧版用分类 id（如 "plastic"）
  description?: string;
  descriptionEn?: string;
  images?: string[];
  bgColor?: string;
  textureGradient?: string;
  inStock?: boolean;
  characteristics?: unknown;
  technicalParameters?: unknown;
  customProcessSections?: unknown;
  applicationScenarios?: unknown;
  updatedAt?: string;
}

async function main() {
  console.log("========================================");
  console.log("  MaterialLab 数据迁移工具");
  console.log("========================================\n");

  // 读取旧数据
  const categoriesPath = path.join(OLD_DATA_DIR, "categories.json");
  const materialsPath = path.join(OLD_DATA_DIR, "materials.json");

  if (!fs.existsSync(categoriesPath)) {
    console.error(`❌ 找不到分类数据文件: ${categoriesPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(materialsPath)) {
    console.error(`❌ 找不到材料数据文件: ${materialsPath}`);
    process.exit(1);
  }

  const oldCategories: OldCategory[] = JSON.parse(
    fs.readFileSync(categoriesPath, "utf-8")
  );
  const oldMaterials: OldMaterial[] = JSON.parse(
    fs.readFileSync(materialsPath, "utf-8")
  );

  console.log(`📂 旧分类数据: ${oldCategories.length} 条`);
  console.log(`📂 旧材料数据: ${oldMaterials.length} 条\n`);

  // 复制上传文件
  console.log("📁 复制上传文件...");
  const newMaterialsDir = path.join(NEW_UPLOADS_DIR, "materials");
  if (!fs.existsSync(newMaterialsDir)) {
    fs.mkdirSync(newMaterialsDir, { recursive: true });
  }

  const oldMaterialsDir = path.join(OLD_UPLOADS_DIR, "materials");
  if (fs.existsSync(oldMaterialsDir)) {
    const files = fs.readdirSync(oldMaterialsDir);
    let copied = 0;
    for (const file of files) {
      const src = path.join(oldMaterialsDir, file);
      const dst = path.join(newMaterialsDir, file);
      if (!fs.existsSync(dst)) {
        fs.copyFileSync(src, dst);
        copied++;
      }
    }
    console.log(`   已复制 ${copied} 个文件（跳过 ${files.length - copied} 个已存在的）\n`);
  } else {
    console.log("   旧上传目录不存在，跳过\n");
  }

  // 迁移分类，记录旧 id -> 新 id 映射
  console.log("🔄 迁移分类数据...");
  const categoryIdMap = new Map<string, string>();

  for (const oldCat of oldCategories) {
    const category = await prisma.category.upsert({
      where: { name: oldCat.name },
      create: {
        name: oldCat.name,
        nameZh: oldCat.nameZh || "",
        description: oldCat.description || "",
        descriptionEn: oldCat.descriptionEn || "",
        bgColor: oldCat.bgColor || "#ffffff",
        texture: oldCat.texture || "",
        image: oldCat.image || "",
      },
      update: {
        nameZh: oldCat.nameZh || "",
        description: oldCat.description || "",
        descriptionEn: oldCat.descriptionEn || "",
        bgColor: oldCat.bgColor || "#ffffff",
        texture: oldCat.texture || "",
        image: oldCat.image || "",
      },
    });

    categoryIdMap.set(oldCat.id, category.id);
    console.log(`   ✅ ${oldCat.nameZh} (${oldCat.name})`);
  }

  // 迁移材料
  console.log("\n🔄 迁移材料数据...");

  for (const oldMat of oldMaterials) {
    const newCategoryId = categoryIdMap.get(oldMat.category);
    if (!newCategoryId) {
      console.log(`   ⚠️ 跳过 ${oldMat.nameZh}：找不到分类 "${oldMat.category}"`);
      continue;
    }

    const material = await prisma.material.upsert({
      where: { name: oldMat.name },
      create: {
        name: oldMat.name,
        nameZh: oldMat.nameZh || "",
        categoryId: newCategoryId,
        description: oldMat.description || "",
        descriptionEn: oldMat.descriptionEn || "",
        bgColor: oldMat.bgColor || "#ffffff",
        textureGradient: oldMat.textureGradient || "",
        inStock: oldMat.inStock ?? true,
        characteristics: JSON.stringify(oldMat.characteristics || {}),
        technicalParameters: JSON.stringify(oldMat.technicalParameters || {}),
        customProcessSections: JSON.stringify(oldMat.customProcessSections || []),
        applicationScenarios: JSON.stringify(oldMat.applicationScenarios || []),
      },
      update: {
        nameZh: oldMat.nameZh || "",
        categoryId: newCategoryId,
        description: oldMat.description || "",
        descriptionEn: oldMat.descriptionEn || "",
        bgColor: oldMat.bgColor || "#ffffff",
        textureGradient: oldMat.textureGradient || "",
        inStock: oldMat.inStock ?? true,
        characteristics: JSON.stringify(oldMat.characteristics || {}),
        technicalParameters: JSON.stringify(oldMat.technicalParameters || {}),
        customProcessSections: JSON.stringify(oldMat.customProcessSections || []),
        applicationScenarios: JSON.stringify(oldMat.applicationScenarios || []),
      },
    });

    // 迁移图片关联
    if (oldMat.images && oldMat.images.length > 0) {
      await prisma.materialImage.deleteMany({
        where: { materialId: material.id },
      });
      await prisma.materialImage.createMany({
        data: oldMat.images.map((imgPath) => ({
          path: imgPath,
          materialId: material.id,
        })),
      });
    }

    console.log(
      `   ✅ ${oldMat.nameZh} (${oldMat.name}) - ${oldMat.images?.length || 0} 张图片`
    );
  }

  // 统计
  const totalCategories = await prisma.category.count();
  const totalMaterials = await prisma.material.count();
  const totalImages = await prisma.materialImage.count();

  console.log("\n========================================");
  console.log("  迁移完成！");
  console.log(`  📁 分类: ${totalCategories}`);
  console.log(`  🧪 材料: ${totalMaterials}`);
  console.log(`  🖼️  图片: ${totalImages}`);
  console.log("========================================\n");

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error("迁移失败:", e);
  prisma.$disconnect();
  process.exit(1);
});
