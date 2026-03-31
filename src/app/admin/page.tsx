"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Category } from "@/types";

type CategoryWithCount = Category & { _count?: { materials: number } };

export default function AdminPage() {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [importStatus, setImportStatus] = useState("");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      setCategories(data);
    } catch (error) {
      console.error("获取分类失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const res = await fetch("/api/export");
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `material-db-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("导出失败:", error);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImportStatus("导入中...");
      const text = await file.text();
      const data = JSON.parse(text);

      const res = await fetch("/api/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (res.ok) {
        setImportStatus(
          `导入成功：${result.imported.categories} 个分类，${result.imported.materials} 种材料`
        );
        fetchCategories();
      } else {
        setImportStatus(`导入失败：${result.error}`);
      }
    } catch (error) {
      setImportStatus(`导入失败：${error}`);
    }

    e.target.value = "";
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
            <p className="text-sm text-gray-500 mt-1">
              管理材料分类与数据
            </p>
          </div>
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-900 transition-colors"
          >
            ← 返回首页
          </Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Data Import/Export */}
        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            数据导入导出
          </h2>
          <div className="flex flex-wrap gap-4">
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              导出全部数据
            </button>
            <label className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm cursor-pointer">
              导入数据
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>
          {importStatus && (
            <p className="mt-3 text-sm text-gray-600">{importStatus}</p>
          )}
          <p className="mt-4 text-xs text-gray-400">
            支持导入旧版 MaterialLab 导出的 JSON 数据文件（含 categories 和
            materials 字段）
          </p>
        </section>

        {/* Categories */}
        <section className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">
            分类管理
          </h2>
          {loading ? (
            <p className="text-gray-400">加载中...</p>
          ) : categories.length === 0 ? (
            <p className="text-gray-400">暂无分类</p>
          ) : (
            <div className="space-y-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-gray-100 hover:bg-gray-50"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-8 h-8 rounded-full"
                      style={{ background: cat.bgColor || "#ccc" }}
                    />
                    <div>
                      <span className="font-medium text-gray-900">
                        {cat.nameZh}
                      </span>
                      <span className="ml-2 text-sm text-gray-400 font-mono">
                        {cat.name}
                      </span>
                    </div>
                  </div>
                  <span className="text-sm text-gray-400">
                    {cat.materials?.length ?? 0} 种材料
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
