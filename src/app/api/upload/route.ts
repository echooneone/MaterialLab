import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "materials");

async function ensureUploadDir() {
  if (!existsSync(UPLOAD_DIR)) {
    await mkdir(UPLOAD_DIR, { recursive: true });
  }
}

// POST /api/upload - 上传图片
export async function POST(request: NextRequest) {
  try {
    await ensureUploadDir();

    const formData = await request.formData();
    const files = formData.getAll("images") as File[];

    if (files.length === 0) {
      return NextResponse.json({ error: "没有上传文件" }, { status: 400 });
    }

    const imagePaths: string[] = [];

    for (const file of files) {
      // 验证文件类型
      if (!file.type.startsWith("image/")) {
        return NextResponse.json({ error: "只允许上传图片文件" }, { status: 400 });
      }

      // 限制文件大小 10MB
      if (file.size > 10 * 1024 * 1024) {
        return NextResponse.json({ error: "文件大小超过限制（最大10MB）" }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const ext = path.extname(file.name) || ".png";
      const uniqueName = `image-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
      const filePath = path.join(UPLOAD_DIR, uniqueName);

      await writeFile(filePath, buffer);
      imagePaths.push(`/uploads/materials/${uniqueName}`);
    }

    return NextResponse.json({
      message: "上传成功",
      imagePaths,
      count: imagePaths.length,
    });
  } catch (error) {
    console.error("图片上传失败:", error);
    return NextResponse.json({ error: "图片上传失败" }, { status: 500 });
  }
}
