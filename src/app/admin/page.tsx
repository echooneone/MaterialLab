"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  ApplicationScenario,
  Category,
  CharacteristicItem,
  Material,
  MaterialImage,
  ProcessContent,
  ProcessDisplayType,
  ProcessSection,
  TechnicalParameterItem,
} from "@/types";

type CategoryWithCount = Category & {
  _count?: { materials: number };
  materials?: { id: string; name: string; nameZh: string }[];
};

type MaterialDraft = Material;

const DISPLAY_OPTIONS: { value: ProcessDisplayType; label: string; hint: string }[] = [
  { value: "paragraph", label: "段落", hint: "默认排版，每行一段" },
  { value: "list", label: "列表", hint: "无序圆点列表" },
  { value: "ordered", label: "有序列表", hint: "1. 2. 3. 编号" },
  { value: "table", label: "表格", hint: '每行使用 " | " 分隔列' },
  { value: "quote", label: "引用", hint: "竖线引用块" },
  { value: "note", label: "提示", hint: "强调提示框" },
];

const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export default function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAuthed(!!d.authenticated))
      .finally(() => setAuthChecked(true));
  }, []);

  if (!authChecked) {
    return (
      <main className="min-h-[60vh] grid place-items-center">
        <p className="font-mono text-xs text-[var(--ink-faint)]">checking session…</p>
      </main>
    );
  }

  if (!authed) {
    return <LoginScreen onSuccess={() => setAuthed(true)} />;
  }

  return <AdminConsole onLogout={() => setAuthed(false)} />;
}

/* ─────────────────── 登录界面 ─────────────────── */

function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, remember }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "登录失败");
        return;
      }
      onSuccess();
    } catch {
      setError("网络错误");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[80vh] grid place-items-center px-6">
      <form
        onSubmit={submit}
        className="w-full max-w-sm card p-8 space-y-6"
        autoComplete="on"
      >
        <header className="space-y-2">
          <span className="eyebrow">Backstage · 管理后台</span>
          <h1 className="font-serif text-3xl text-[var(--ink)] tracking-tight">
            登录 / Sign in
          </h1>
          <p className="text-sm text-[var(--ink-soft)]">
            输入管理员密码以访问数据维护台。
          </p>
        </header>

        <label className="block space-y-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)]">
            密码 / Password
          </span>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 bg-transparent border border-[var(--line-strong)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] text-[var(--ink)]"
            required
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-[var(--ink-soft)] select-none">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          记住此浏览器（30 天）
        </label>

        {error && (
          <p className="text-sm text-[var(--accent)] font-mono">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-5 py-2.5 bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--accent)] transition-colors font-mono text-xs uppercase tracking-widest rounded-[var(--radius-sm)] disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

/* ─────────────────── 控制台主体 ─────────────────── */

function AdminConsole({ onLogout }: { onLogout: () => void }) {
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [selectedCat, setSelectedCat] = useState<string | null>(null);
  const [selectedMat, setSelectedMat] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState("");

  const refreshCategories = useCallback(async () => {
    const res = await fetch("/api/categories", { cache: "no-store" });
    const data: CategoryWithCount[] = await res.json();
    data.forEach((c) => {
      c._count = { materials: c.materials?.length ?? 0 };
    });
    setCategories(data);
    setLoadingCats(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshCategories();
  }, [refreshCategories]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    onLogout();
  };

  const handleExport = async () => {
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
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setImportStatus("导入中…");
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
          `导入成功 · ${result.imported.categories} 分类 / ${result.imported.materials} 材料`
        );
        refreshCategories();
      } else {
        setImportStatus(`导入失败 · ${result.error}`);
      }
    } catch (err) {
      setImportStatus(`导入失败 · ${String(err)}`);
    }
    e.target.value = "";
  };

  const currentCat = categories.find((c) => c.id === selectedCat) || null;

  return (
    <main className="pb-24">
      <section className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1480px] mx-auto px-6 md:px-10 py-6 flex flex-wrap items-center gap-4">
          <div className="flex-1">
            <span className="eyebrow">Backstage · 管理后台</span>
            <h1 className="mt-1 font-serif text-2xl md:text-3xl text-[var(--ink)] tracking-tight">
              数据维护台
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--ink)] text-[var(--ink)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]"
            >
              Export ↓
            </button>
            <label className="px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--ink)] text-[var(--ink)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)] cursor-pointer">
              Import ↑
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--accent)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]"
            >
              Logout
            </button>
          </div>
          {importStatus && (
            <div className="basis-full text-xs text-[var(--ink-soft)] font-mono">
              {importStatus}
            </div>
          )}
        </div>
      </section>

      <section className="max-w-[1480px] mx-auto px-4 md:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-3">
            <CategoryColumn
              categories={categories}
              loading={loadingCats}
              selectedId={selectedCat}
              onSelect={(id) => {
                setSelectedCat(id);
                setSelectedMat(null);
              }}
              onChanged={refreshCategories}
            />
          </div>
          <div className="lg:col-span-3">
            {currentCat ? (
              <MaterialColumn
                category={currentCat}
                selectedId={selectedMat}
                onSelect={setSelectedMat}
                onChanged={refreshCategories}
              />
            ) : (
              <EmptyHint label="← 选择左侧分类" />
            )}
          </div>
          <div className="lg:col-span-6">
            {selectedMat ? (
              <MaterialEditor
                materialId={selectedMat}
                categories={categories}
                onSaved={refreshCategories}
                onDeleted={() => {
                  setSelectedMat(null);
                  refreshCategories();
                }}
              />
            ) : (
              <EmptyHint label="← 选择材料以开始编辑" />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function EmptyHint({ label }: { label: string }) {
  return (
    <div className="card p-8 text-center text-[var(--ink-faint)] text-sm font-mono min-h-[200px] grid place-items-center">
      {label}
    </div>
  );
}

/* ─────────────────── 分类列 ─────────────────── */

function CategoryColumn({
  categories,
  loading,
  selectedId,
  onSelect,
  onChanged,
}: {
  categories: CategoryWithCount[];
  loading: boolean;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChanged: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<CategoryWithCount | null>(null);

  return (
    <div className="card p-4">
      <header className="flex items-center justify-between mb-3">
        <div>
          <span className="eyebrow">Categories</span>
          <h2 className="font-serif text-lg text-[var(--ink)]">分类</h2>
        </div>
        <button
          onClick={() => {
            setAdding(true);
            setEditing(null);
          }}
          className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)] hover:text-[var(--ink)]"
        >
          + 新增
        </button>
      </header>

      {loading ? (
        <p className="text-xs font-mono text-[var(--ink-faint)]">loading…</p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {categories.map((cat, idx) => (
            <li key={cat.id} className="flex items-stretch">
              <button
                onClick={() => onSelect(cat.id)}
                className={`flex-1 text-left flex items-center gap-3 py-2.5 px-2 rounded-[var(--radius-sm)] transition-colors ${
                  selectedId === cat.id
                    ? "bg-[var(--surface-2)]"
                    : "hover:bg-[var(--surface-2)]"
                }`}
              >
                <span className="font-mono text-[10px] text-[var(--ink-faint)] tabular-nums w-6">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className="block w-7 h-7 rounded-[var(--radius-sm)] border border-[var(--line)]"
                  style={{
                    background: "var(--paper-deep)",
                    backgroundImage: cat.image ? `url(${cat.image})` : undefined,
                    backgroundSize: "cover",
                  }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-[var(--ink)] truncate">
                    {cat.nameZh}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)] truncate">
                    {cat.name}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-[var(--ink-faint)] tabular-nums">
                  {cat._count?.materials ?? 0}
                </span>
              </button>
              <button
                onClick={() => {
                  setEditing(cat);
                  setAdding(false);
                }}
                className="px-2 text-[10px] font-mono text-[var(--ink-faint)] hover:text-[var(--ink)]"
              >
                edit
              </button>
            </li>
          ))}
        </ul>
      )}

      {(adding || editing) && (
        <div className="mt-4 pt-4 border-t border-[var(--line)]">
          <CategoryForm
            initial={editing}
            onCancel={() => {
              setAdding(false);
              setEditing(null);
            }}
            onSaved={() => {
              setAdding(false);
              setEditing(null);
              onChanged();
            }}
          />
        </div>
      )}
    </div>
  );
}

function CategoryForm({
  initial,
  onCancel,
  onSaved,
}: {
  initial: CategoryWithCount | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState({
    name: initial?.name ?? "",
    nameZh: initial?.nameZh ?? "",
    description: initial?.description ?? "",
    descriptionEn: initial?.descriptionEn ?? "",
    image: initial?.image ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const url = initial
        ? `/api/categories/${initial.id}`
        : "/api/categories";
      const method = initial ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      if (!res.ok) {
        const e = await res.json();
        setErr(e?.error || "保存失败");
        return;
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!initial) return;
    if (!confirm(`确认删除分类「${initial.nameZh}」？其下材料将一并失去归属。`))
      return;
    await fetch(`/api/categories/${initial.id}`, { method: "DELETE" });
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-3 text-sm">
      <h3 className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)]">
        {initial ? "Edit category" : "New category"}
      </h3>
      <Field
        label="中文名"
        value={draft.nameZh}
        onChange={(v) => setDraft({ ...draft, nameZh: v })}
        required
      />
      <Field
        label="英文名 (唯一)"
        value={draft.name}
        onChange={(v) => setDraft({ ...draft, name: v })}
        required
      />
      <Field
        label="中文描述"
        value={draft.description}
        onChange={(v) => setDraft({ ...draft, description: v })}
      />
      <Field
        label="英文描述"
        value={draft.descriptionEn}
        onChange={(v) => setDraft({ ...draft, descriptionEn: v })}
      />
      <div className="grid grid-cols-2 gap-2">
        <Field
          label="封面图路径"
          value={draft.image}
          onChange={(v) => setDraft({ ...draft, image: v })}
        />
      </div>
      {err && <p className="text-xs text-[var(--accent)] font-mono">{err}</p>}
      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-3 py-1.5 bg-[var(--ink)] text-[var(--paper)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)] disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 border border-[var(--line-strong)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]"
        >
          Cancel
        </button>
        {initial && (
          <button
            type="button"
            onClick={remove}
            className="ml-auto px-3 py-1.5 text-[var(--accent)] font-mono text-[11px] uppercase tracking-widest"
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}

/* ─────────────────── 材料列 ─────────────────── */

function MaterialColumn({
  category,
  selectedId,
  onSelect,
  onChanged,
}: {
  category: CategoryWithCount;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onChanged: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [nameZh, setNameZh] = useState("");

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/materials", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        nameZh,
        categoryId: category.id,
        characteristics: { items: [] },
        technicalParameters: { items: [] },
        customProcessSections: [],
        applicationScenarios: [],
      }),
    });
    if (res.ok) {
      const m = await res.json();
      setCreating(false);
      setName("");
      setNameZh("");
      onChanged();
      onSelect(m.id);
    } else {
      const e = await res.json();
      alert(e?.error || "创建失败");
    }
  };

  const materials = category.materials ?? [];

  return (
    <div className="card p-4">
      <header className="flex items-center justify-between mb-3">
        <div className="min-w-0">
          <span className="eyebrow">Materials</span>
          <h2 className="font-serif text-lg text-[var(--ink)] truncate">
            {category.nameZh}
          </h2>
        </div>
        <button
          onClick={() => setCreating((v) => !v)}
          className="font-mono text-[11px] uppercase tracking-widest text-[var(--accent)] hover:text-[var(--ink)]"
        >
          + 新增
        </button>
      </header>

      {creating && (
        <form
          onSubmit={create}
          className="mb-3 p-3 border border-[var(--line)] rounded-[var(--radius-sm)] space-y-2"
        >
          <Field label="中文名" value={nameZh} onChange={setNameZh} required />
          <Field label="英文名 (唯一)" value={name} onChange={setName} required />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-3 py-1.5 bg-[var(--ink)] text-[var(--paper)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="px-3 py-1.5 border border-[var(--line-strong)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {materials.length === 0 ? (
        <p className="text-xs font-mono text-[var(--ink-faint)] py-4">
          暂无材料
        </p>
      ) : (
        <ul className="divide-y divide-[var(--line)]">
          {materials.map((m, idx) => (
            <li key={m.id}>
              <button
                onClick={() => onSelect(m.id)}
                className={`w-full text-left flex items-center gap-3 py-2.5 px-2 rounded-[var(--radius-sm)] transition-colors ${
                  selectedId === m.id
                    ? "bg-[var(--surface-2)]"
                    : "hover:bg-[var(--surface-2)]"
                }`}
              >
                <span className="font-mono text-[10px] text-[var(--ink-faint)] tabular-nums w-6">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-[var(--ink)] truncate">
                    {m.nameZh}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)] truncate">
                    {m.name}
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─────────────────── 材料编辑器 ─────────────────── */

function MaterialEditor({
  materialId,
  categories,
  onSaved,
  onDeleted,
}: {
  materialId: string;
  categories: CategoryWithCount[];
  onSaved: () => void;
  onDeleted: () => void;
}) {
  const [draft, setDraft] = useState<MaterialDraft | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<
    "basic" | "char" | "tech" | "process" | "apps" | "images"
  >("basic");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/materials/${materialId}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: MaterialDraft) => {
        if (!d.characteristics || Array.isArray(d.characteristics)) {
          d.characteristics = { items: [] };
        }
        if (!d.technicalParameters || Array.isArray(d.technicalParameters)) {
          d.technicalParameters = { items: [] };
        }
        if (!Array.isArray(d.customProcessSections)) d.customProcessSections = [];
        if (!Array.isArray(d.applicationScenarios)) d.applicationScenarios = [];
        if (!Array.isArray(d.images)) d.images = [];
        setDraft(d);
      })
      .finally(() => setLoading(false));
  }, [materialId]);

  const update = useCallback(
    <K extends keyof MaterialDraft>(key: K, value: MaterialDraft[K]) =>
      setDraft((d) => (d ? { ...d, [key]: value } : d)),
    []
  );

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    setError(null);
    try {
      const body = {
        ...draft,
        images: draft.images.map((i) => i.path),
      };
      const res = await fetch(`/api/materials/${materialId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const e = await res.json();
        setError(e?.error || "保存失败");
        return;
      }
      const updated = await res.json();
      setDraft(updated);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft) return;
    if (!confirm(`确认删除材料「${draft.nameZh}」？此操作不可撤销。`)) return;
    await fetch(`/api/materials/${materialId}`, { method: "DELETE" });
    onDeleted();
  };

  if (loading || !draft) {
    return <EmptyHint label="loading…" />;
  }

  const tabs: { id: typeof tab; label: string; en: string }[] = [
    { id: "basic", label: "基本", en: "Basic" },
    { id: "char", label: "特性", en: "Characteristics" },
    { id: "tech", label: "参数", en: "Specifications" },
    { id: "process", label: "工艺章节", en: "Process" },
    { id: "apps", label: "应用场景", en: "Applications" },
    { id: "images", label: "图片", en: "Images" },
  ];

  return (
    <div className="card overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 px-5 py-4 border-b border-[var(--line)] bg-[var(--surface-2)]">
        <div className="flex-1 min-w-0">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
            Editing material
          </span>
          <h3 className="font-serif text-xl text-[var(--ink)] truncate">
            {draft.nameZh}{" "}
            <span className="font-mono text-xs text-[var(--ink-faint)] tracking-widest">
              {draft.name}
            </span>
          </h3>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-1.5 bg-[var(--ink)] text-[var(--paper)] hover:bg-[var(--accent)] font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)] disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button
          onClick={remove}
          className="px-4 py-1.5 text-[var(--accent)] font-mono text-[11px] uppercase tracking-widest"
        >
          Delete
        </button>
      </header>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 px-5 py-2 border-b border-[var(--line)] bg-[var(--surface)]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`text-xs py-1.5 transition-colors ${
              tab === t.id
                ? "text-[var(--ink)] border-b-2 border-[var(--accent)]"
                : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
            }`}
          >
            {t.label}
            <span className="ml-1.5 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
              {t.en}
            </span>
          </button>
        ))}
      </nav>

      <div className="p-5 space-y-4">
        {error && (
          <p className="text-xs text-[var(--accent)] font-mono">{error}</p>
        )}

        {tab === "basic" && (
          <BasicTab draft={draft} update={update} categories={categories} />
        )}
        {tab === "char" && (
          <CharacteristicsTab
            items={draft.characteristics?.items ?? []}
            onChange={(items) => update("characteristics", { items })}
          />
        )}
        {tab === "tech" && (
          <TechnicalTab
            items={draft.technicalParameters?.items ?? []}
            onChange={(items) => update("technicalParameters", { items })}
          />
        )}
        {tab === "process" && (
          <ProcessTab
            sections={draft.customProcessSections ?? []}
            onChange={(s) => update("customProcessSections", s)}
          />
        )}
        {tab === "apps" && (
          <ApplicationsTab
            items={draft.applicationScenarios ?? []}
            onChange={(s) => update("applicationScenarios", s)}
          />
        )}
        {tab === "images" && (
          <ImagesTab
            images={draft.images ?? []}
            onChange={(imgs) => update("images", imgs)}
          />
        )}
      </div>
    </div>
  );
}

/* ─────────────────── Tabs ─────────────────── */

function BasicTab({
  draft,
  update,
  categories,
}: {
  draft: MaterialDraft;
  update: <K extends keyof MaterialDraft>(k: K, v: MaterialDraft[K]) => void;
  categories: CategoryWithCount[];
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="中文名"
          value={draft.nameZh}
          onChange={(v) => update("nameZh", v)}
        />
        <Field
          label="英文名 (唯一)"
          value={draft.name}
          onChange={(v) => update("name", v)}
        />
      </div>
      <label className="block space-y-1">
        <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)]">
          所属分类
        </span>
        <select
          value={draft.categoryId}
          onChange={(e) => update("categoryId", e.target.value)}
          className="w-full px-3 py-2 bg-transparent border border-[var(--line-strong)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] text-sm"
        >
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameZh} · {c.name}
            </option>
          ))}
        </select>
      </label>
      <Field
        label="中文描述"
        value={draft.description}
        onChange={(v) => update("description", v)}
        textarea
      />
      <Field
        label="英文描述"
        value={draft.descriptionEn}
        onChange={(v) => update("descriptionEn", v)}
        textarea
      />
      <div className="grid grid-cols-1 gap-3">
        <Field
          label="纹理 / 渐变 (CSS background)"
          value={draft.textureGradient}
          onChange={(v) => update("textureGradient", v)}
        />
      </div>
    </div>
  );
}

function CharacteristicsTab({
  items,
  onChange,
}: {
  items: CharacteristicItem[];
  onChange: (items: CharacteristicItem[]) => void;
}) {
  const update = (i: number, patch: Partial<CharacteristicItem>) => {
    const next = items.slice();
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const add = () =>
    onChange([
      ...items,
      { key: uid(), title: "", titleEn: "", value: "", valueEn: "" },
    ]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)] pb-1 border-b border-[var(--line)]">
        <span>属性 中</span>
        <span>属性 EN</span>
        <span>数值 中</span>
        <span>数值 EN</span>
        <span></span>
      </div>
      {items.map((it, i) => (
        <div
          key={it.key || i}
          className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-start"
        >
          <Inline value={it.title} onChange={(v) => update(i, { title: v })} />
          <Inline value={it.titleEn} onChange={(v) => update(i, { titleEn: v })} />
          <Inline value={it.value} onChange={(v) => update(i, { value: v })} />
          <Inline value={it.valueEn} onChange={(v) => update(i, { valueEn: v })} />
          <RowDelete onClick={() => remove(i)} />
        </div>
      ))}
      <AddRowButton onClick={add} label="新增特性" />
    </div>
  );
}

function TechnicalTab({
  items,
  onChange,
}: {
  items: TechnicalParameterItem[];
  onChange: (items: TechnicalParameterItem[]) => void;
}) {
  const update = (i: number, patch: Partial<TechnicalParameterItem>) => {
    const next = items.slice();
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const add = () =>
    onChange([
      ...items,
      {
        key: uid(),
        title: "",
        titleEn: "",
        value: "",
        valueEn: "",
        unit: "",
        unitEn: "",
      },
    ]);
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1.2fr_1fr_0.8fr_auto] gap-2 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)] pb-1 border-b border-[var(--line)]">
        <span>属性 中/EN</span>
        <span>数值 中/EN</span>
        <span>单位 中/EN</span>
        <span></span>
      </div>
      {items.map((it, i) => (
        <div
          key={it.key || i}
          className="grid grid-cols-[1.2fr_1fr_0.8fr_auto] gap-2 items-start"
        >
          <div className="space-y-1">
            <Inline value={it.title} onChange={(v) => update(i, { title: v })} placeholder="中文" />
            <Inline value={it.titleEn} onChange={(v) => update(i, { titleEn: v })} placeholder="EN" />
          </div>
          <div className="space-y-1">
            <Inline value={it.value} onChange={(v) => update(i, { value: v })} placeholder="中文" />
            <Inline value={it.valueEn} onChange={(v) => update(i, { valueEn: v })} placeholder="EN" />
          </div>
          <div className="space-y-1">
            <Inline value={it.unit ?? ""} onChange={(v) => update(i, { unit: v })} placeholder="中文" />
            <Inline value={it.unitEn ?? ""} onChange={(v) => update(i, { unitEn: v })} placeholder="EN" />
          </div>
          <RowDelete onClick={() => remove(i)} />
        </div>
      ))}
      <AddRowButton onClick={add} label="新增参数" />
    </div>
  );
}

function ProcessTab({
  sections,
  onChange,
}: {
  sections: ProcessSection[];
  onChange: (s: ProcessSection[]) => void;
}) {
  const updateSection = (i: number, patch: Partial<ProcessSection>) => {
    const next = sections.slice();
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const removeSection = (i: number) =>
    onChange(sections.filter((_, idx) => idx !== i));
  const addSection = () =>
    onChange([
      ...sections,
      { id: uid(), title: "新章节", titleEn: "New section", content: [] },
    ]);
  const moveSection = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = sections.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-5">
      {sections.map((sec, i) => (
        <div
          key={sec.id || i}
          className="border border-[var(--line)] rounded-[var(--radius-sm)] p-4 space-y-3 bg-[var(--surface)]"
        >
          <header className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[10px] text-[var(--ink-faint)] tabular-nums">
              §{String(i + 1).padStart(2, "0")}
            </span>
            <Inline
              value={sec.title}
              onChange={(v) => updateSection(i, { title: v })}
              placeholder="章节中文标题"
              className="flex-1 min-w-[120px]"
            />
            <Inline
              value={sec.titleEn}
              onChange={(v) => updateSection(i, { titleEn: v })}
              placeholder="Section EN title"
              className="flex-1 min-w-[120px]"
            />
            <button
              type="button"
              onClick={() => moveSection(i, -1)}
              className="font-mono text-[10px] text-[var(--ink-faint)] hover:text-[var(--ink)] px-1"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => moveSection(i, 1)}
              className="font-mono text-[10px] text-[var(--ink-faint)] hover:text-[var(--ink)] px-1"
            >
              ↓
            </button>
            <RowDelete onClick={() => removeSection(i)} />
          </header>
          <ProcessContentBlocks
            blocks={sec.content}
            onChange={(blocks) => updateSection(i, { content: blocks })}
          />
        </div>
      ))}
      <AddRowButton onClick={addSection} label="新增章节" />
    </div>
  );
}

function ProcessContentBlocks({
  blocks,
  onChange,
}: {
  blocks: ProcessContent[];
  onChange: (b: ProcessContent[]) => void;
}) {
  const update = (i: number, patch: Partial<ProcessContent>) => {
    const next = blocks.slice();
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const remove = (i: number) => onChange(blocks.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...blocks,
      {
        type: "block",
        title: "",
        titleEn: "",
        content: [""],
        contentEn: [""],
        displayType: "paragraph",
      },
    ]);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const next = blocks.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3 pl-4 border-l-2 border-[var(--line)]">
      {blocks.map((b, i) => (
        <div
          key={i}
          className="space-y-2 p-3 border border-[var(--line)] rounded-[var(--radius-sm)] bg-[var(--paper)]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Inline
              value={b.title}
              onChange={(v) => update(i, { title: v })}
              placeholder="子标题中文"
              className="flex-1 min-w-[120px]"
            />
            <Inline
              value={b.titleEn}
              onChange={(v) => update(i, { titleEn: v })}
              placeholder="Sub EN"
              className="flex-1 min-w-[120px]"
            />
            <select
              value={b.displayType ?? "paragraph"}
              onChange={(e) =>
                update(i, { displayType: e.target.value as ProcessDisplayType })
              }
              className="px-2 py-1 text-xs bg-transparent border border-[var(--line-strong)] rounded-[var(--radius-sm)]"
              title={
                DISPLAY_OPTIONS.find(
                  (o) => o.value === (b.displayType ?? "paragraph")
                )?.hint
              }
            >
              {DISPLAY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => move(i, -1)}
              className="font-mono text-[10px] text-[var(--ink-faint)] hover:text-[var(--ink)] px-1"
            >
              ↑
            </button>
            <button
              type="button"
              onClick={() => move(i, 1)}
              className="font-mono text-[10px] text-[var(--ink-faint)] hover:text-[var(--ink)] px-1"
            >
              ↓
            </button>
            <RowDelete onClick={() => remove(i)} />
          </div>

          <ContentLinesEditor
            label="中文内容"
            lines={b.content}
            onChange={(lines) => update(i, { content: lines })}
            displayType={b.displayType ?? "paragraph"}
          />
          <ContentLinesEditor
            label="英文内容"
            lines={b.contentEn}
            onChange={(lines) => update(i, { contentEn: lines })}
            displayType={b.displayType ?? "paragraph"}
          />
        </div>
      ))}
      <AddRowButton onClick={add} label="新增内容块" small />
    </div>
  );
}

function ContentLinesEditor({
  label,
  lines,
  onChange,
  displayType,
}: {
  label: string;
  lines: string[];
  onChange: (lines: string[]) => void;
  displayType: ProcessDisplayType;
}) {
  const add = () => onChange([...lines, ""]);
  const remove = (i: number) => onChange(lines.filter((_, idx) => idx !== i));
  const update = (i: number, v: string) => {
    const next = lines.slice();
    next[i] = v;
    onChange(next);
  };

  const placeholder = useMemo(() => {
    if (displayType === "table")
      return '使用 " | " 分隔列  例如：抗拉强度 | 70 | MPa';
    if (displayType === "list" || displayType === "ordered") return "一行一项";
    return "段落文本";
  }, [displayType]);

  return (
    <div className="space-y-1">
      <div className="font-mono text-[10px] uppercase tracking-widest text-[var(--ink-faint)]">
        {label}
      </div>
      <div className="space-y-1">
        {lines.map((ln, i) => (
          <div key={i} className="flex gap-2 items-start">
            <textarea
              value={ln}
              onChange={(e) => update(i, e.target.value)}
              rows={
                displayType === "paragraph" ||
                displayType === "quote" ||
                displayType === "note"
                  ? 2
                  : 1
              }
              placeholder={placeholder}
              className="flex-1 px-2 py-1 text-sm bg-transparent border border-[var(--line)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] resize-y"
            />
            <RowDelete onClick={() => remove(i)} />
          </div>
        ))}
        <button
          type="button"
          onClick={add}
          className="font-mono text-[10px] uppercase tracking-widest text-[var(--accent)] hover:text-[var(--ink)]"
        >
          + 添加一行
        </button>
      </div>
    </div>
  );
}

function ApplicationsTab({
  items,
  onChange,
}: {
  items: ApplicationScenario[];
  onChange: (items: ApplicationScenario[]) => void;
}) {
  const update = (i: number, patch: Partial<ApplicationScenario>) => {
    const next = items.slice();
    next[i] = { ...next[i], ...patch };
    onChange(next);
  };
  const remove = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const add = () =>
    onChange([
      ...items,
      { category: "", categoryEn: "", description: "", descriptionEn: "" },
    ]);
  return (
    <div className="space-y-3">
      {items.map((s, i) => (
        <div
          key={i}
          className="border border-[var(--line)] rounded-[var(--radius-sm)] p-3 space-y-2 bg-[var(--surface)]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Inline
              value={s.category}
              onChange={(v) => update(i, { category: v })}
              placeholder="场景中文"
              className="flex-1 min-w-[120px]"
            />
            <Inline
              value={s.categoryEn}
              onChange={(v) => update(i, { categoryEn: v })}
              placeholder="Scenario EN"
              className="flex-1 min-w-[120px]"
            />
            <RowDelete onClick={() => remove(i)} />
          </div>
          <Field
            label="中文描述"
            value={s.description}
            onChange={(v) => update(i, { description: v })}
            textarea
          />
          <Field
            label="英文描述"
            value={s.descriptionEn}
            onChange={(v) => update(i, { descriptionEn: v })}
            textarea
          />
        </div>
      ))}
      <AddRowButton onClick={add} label="新增场景" />
    </div>
  );
}

function ImagesTab({
  images,
  onChange,
}: {
  images: MaterialImage[];
  onChange: (imgs: MaterialImage[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    setErr(null);
    try {
      const fd = new FormData();
      for (const f of Array.from(files)) fd.append("images", f);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data?.error || "上传失败");
        return;
      }
      const newImgs: MaterialImage[] = data.imagePaths.map((p: string) => ({
        id: uid(),
        path: p,
        materialId: "",
        createdAt: new Date().toISOString(),
      }));
      onChange([...images, ...newImgs]);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const remove = (i: number) => onChange(images.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= images.length) return;
    const next = images.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--line-strong)] hover:border-[var(--ink)] cursor-pointer font-mono text-[11px] uppercase tracking-widest rounded-[var(--radius-sm)]">
        {uploading ? "Uploading…" : "+ Upload images"}
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={upload}
          className="hidden"
        />
      </label>
      {err && <p className="text-xs text-[var(--accent)] font-mono">{err}</p>}
      <p className="text-xs text-[var(--ink-faint)]">
        保存后图片记录才会写入数据库。最大 10MB / 张。
      </p>
      {images.length === 0 ? (
        <p className="text-xs font-mono text-[var(--ink-faint)] py-4">
          暂无图片
        </p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((img, i) => (
            <li
              key={img.id || img.path + i}
              className="border border-[var(--line)] rounded-[var(--radius-sm)] overflow-hidden"
            >
              <div
                className="aspect-square bg-[var(--paper-deep)] bg-center bg-cover"
                style={{ backgroundImage: `url(${img.path})` }}
              />
              <div className="flex items-center justify-between px-2 py-1.5 text-[10px] font-mono text-[var(--ink-faint)]">
                <span className="truncate">{img.path.split("/").pop()}</span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => move(i, -1)}
                    className="hover:text-[var(--ink)]"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => move(i, 1)}
                    className="hover:text-[var(--ink)]"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() => remove(i)}
                    className="hover:text-[var(--accent)]"
                  >
                    ×
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─────────────────── 共用控件 ─────────────────── */

function Field({
  label,
  value,
  onChange,
  required,
  textarea,
  type,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  textarea?: boolean;
  type?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="font-mono text-[11px] uppercase tracking-widest text-[var(--ink-faint)]">
        {label}
      </span>
      {textarea ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          rows={3}
          className="w-full px-3 py-2 bg-transparent border border-[var(--line-strong)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] text-sm resize-y"
        />
      ) : (
        <input
          type={type || "text"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          className="w-full px-3 py-2 bg-transparent border border-[var(--line-strong)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] text-sm"
        />
      )}
    </label>
  );
}

function Inline({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`px-2 py-1 text-sm bg-transparent border border-[var(--line)] focus:border-[var(--ink)] outline-none rounded-[var(--radius-sm)] ${
        className ?? "w-full"
      }`}
    />
  );
}

function RowDelete({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="font-mono text-xs text-[var(--ink-faint)] hover:text-[var(--accent)] px-2 py-1"
      title="删除"
    >
      ×
    </button>
  );
}

function AddRowButton({
  onClick,
  label,
  small,
}: {
  onClick: () => void;
  label: string;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`font-mono uppercase tracking-widest text-[var(--accent)] hover:text-[var(--ink)] ${
        small ? "text-[10px]" : "text-xs"
      }`}
    >
      + {label}
    </button>
  );
}
