import React, { useState } from "react";
import { Plus, Trash2, Search, ChevronDown, ChevronRight } from "lucide-react";
import { UiLang } from "../types";
import { COPY } from "../i18n";

interface VisualFormEditorProps {
  parameters: Record<string, unknown>;
  schema?: Record<string, any>;
  lang: UiLang;
  onChange: (next: Record<string, unknown>) => void;
}

const FIELD_LABELS: Record<string, { zh: string; ja: string }> = {
  title: { zh: "主标题", ja: "タイトル" },
  subtext: { zh: "副标题 / 说明", ja: "サブタイトル" },
  center: { zh: "中心文案", ja: "中央ラベル" },
  laneLabel: { zh: "泳道列标题", ja: "レーン見出し" },
  layers: { zh: "架构层级", ja: "レイヤー構成" },
  nodes: { zh: "节点列表", ja: "ノード一覧" },
  edges: { zh: "连线关系", ja: "接続エッジ" },
  milestones: { zh: "时间里程碑", ja: "マイルストーン" },
  periods: { zh: "时间周期", ja: "期間列" },
  lanes: { zh: "团队 / 泳道", ja: "レーン" },
  initiatives: { zh: "规划事项", ja: "施策・タスク" },
  strengths: { zh: "优势 (Strengths)", ja: "強み (Strengths)" },
  weaknesses: { zh: "劣势 (Weaknesses)", ja: "弱み (Weaknesses)" },
  opportunities: { zh: "机会 (Opportunities)", ja: "機会 (Opportunities)" },
  threats: { zh: "威胁 (Threats)", ja: "脅威 (Threats)" },
  sides: { zh: "对比双方", ja: "比較対象" },
  stages: { zh: "阶段步骤", ja: "ステージ" },
  points: { zh: "要点列表", ja: "ポイント" },
  traits: { zh: "特征短语", ja: "特徴キーワード" },
  name: { zh: "名称", ja: "名前" },
  label: { zh: "标签名称", ja: "ラベル" },
  description: { zh: "详细说明", ja: "説明" },
  icon: { zh: "图标 ID", ja: "アイコン ID" },
  date: { zh: "日期", ja: "日付" },
  value: { zh: "数值", ja: "数値" },
  layer: { zh: "所属层级", ja: "所属レイヤー" },
  lane: { zh: "所属泳道", ja: "所属レーン" },
  start: { zh: "起始周期", ja: "開始時期" },
  end: { zh: "结束周期", ja: "終了時期" },
  from: { zh: "起点 ID", ja: "始点 ID" },
  to: { zh: "终点 ID", ja: "終点 ID" },
  parent: { zh: "父节点 ID", ja: "親ノード ID" },
  kind: { zh: "节点类型", ja: "ノード種別" },
  id: { zh: "唯一标识 ID", ja: "識別 ID" },
};

function labelForKey(key: string, lang: UiLang): string {
  const mapped = FIELD_LABELS[key];
  if (mapped) return mapped[lang];
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase());
}

function IconField({
  value,
  lang,
  onChange,
}: {
  value: string;
  lang: UiLang;
  onChange: (next: string) => void;
}) {
  const t = COPY[lang];
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Array<{ id: string; set: string }>>([]);
  const [searching, setSearching] = useState(false);

  const runSearch = async (q: string) => {
    setQuery(q);
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/icons?query=${encodeURIComponent(q.trim())}&limit=10`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.icons ?? []);
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="tabler:rocket"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        >
          {t.pickIcon}
        </button>
      </div>
      {open && (
        <div className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 p-2 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => runSearch(e.target.value)}
              placeholder={t.iconSearchPlaceholder}
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 pl-7 pr-2 py-1 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          {searching && <p className="text-[11px] text-slate-500">Searching...</p>}
          {!searching && results.length > 0 && (
            <div className="max-h-32 overflow-y-auto divide-y divide-slate-200/70 dark:divide-slate-800">
              {results.map((ic) => (
                <button
                  key={ic.id}
                  type="button"
                  onClick={() => {
                    onChange(ic.id);
                    setOpen(false);
                  }}
                  className="w-full text-left px-2 py-1 text-[11px] font-mono-tabular text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/50 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {ic.id}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function cloneBlankFromItem(sample: unknown): unknown {
  if (typeof sample === "string") return "";
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (Array.isArray(sample)) return [];
  if (sample && typeof sample === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(sample)) {
      if (k === "id") out[k] = `item-${Math.floor(Math.random() * 900 + 100)}`;
      else if (k === "icon") out[k] = "tabler:circle-check";
      else if (typeof v === "string") out[k] = "";
      else if (typeof v === "number") out[k] = v;
      else if (Array.isArray(v)) out[k] = v.length > 0 && typeof v[0] === "string" ? [""] : [];
      else out[k] = v;
    }
    return out;
  }
  return "";
}

export function VisualFormEditor({ parameters, schema, lang, onChange }: VisualFormEditorProps) {
  const t = COPY[lang];
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleSection = (key: string) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateKey = (key: string, val: unknown) => {
    onChange({ ...parameters, [key]: val });
  };

  const renderValue = (
    key: string,
    value: unknown,
    path: string,
    setVal: (next: unknown) => void,
    fieldSchema?: Record<string, any>,
  ): React.ReactNode => {
    // String field
    if (typeof value === "string") {
      if (key === "icon") {
        return <IconField value={value} lang={lang} onChange={setVal} />;
      }
      if (Array.isArray(fieldSchema?.enum) && fieldSchema.enum.length > 0) {
        return (
          <select
            value={value}
            onChange={(e) => setVal(e.target.value)}
            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            {fieldSchema.enum.map((opt: string) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      }
      const isLong = key === "description" || key === "subtext" || value.length > 36;
      if (isLong) {
        return (
          <textarea
            rows={2}
            value={value}
            onChange={(e) => setVal(e.target.value)}
            className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y"
          />
        );
      }
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => setVal(e.target.value)}
          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      );
    }

    // Number field
    if (typeof value === "number") {
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => setVal(Number(e.target.value))}
          className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono-tabular text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      );
    }

    // Boolean field
    if (typeof value === "boolean") {
      return (
        <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={value}
            onChange={(e) => setVal(e.target.checked)}
            className="rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
          />
          <span>{value ? "Enabled" : "Disabled"}</span>
        </label>
      );
    }

    // Array field
    if (Array.isArray(value)) {
      const isCollapsed = collapsed[path] ?? false;
      const itemSchema = fieldSchema?.items;
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => toggleSection(path)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{labelForKey(key, lang)}</span>
              <span className="font-mono-tabular text-[11px] font-normal text-slate-400">· {value.length}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const sample = value[value.length - 1] ?? "";
                setVal([...value, cloneBlankFromItem(sample)]);
                if (isCollapsed) toggleSection(path);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3" />
              {t.addItem}
            </button>
          </div>

          {!isCollapsed && (
            <div className="space-y-2.5 pl-2 border-l border-slate-200 dark:border-slate-800">
              {value.map((item, idx) => {
                const itemPath = `${path}.${idx}`;
                if (typeof item === "string") {
                  return (
                    <div key={itemPath} className="flex items-center gap-1.5">
                      <span className="text-[11px] font-mono-tabular text-slate-400 w-4 shrink-0">{idx + 1}.</span>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const copy = [...value];
                          copy[idx] = e.target.value;
                          setVal(copy);
                        }}
                        className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        title={t.removeItem}
                        onClick={() => setVal(value.filter((_, i) => i !== idx))}
                        className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                }

                if (item && typeof item === "object" && !Array.isArray(item)) {
                  const obj = item as Record<string, unknown>;
                  const summaryTitle =
                    (obj.title as string) ||
                    (obj.label as string) ||
                    (obj.name as string) ||
                    (obj.from && obj.to ? `${obj.from} → ${obj.to}` : `#${idx + 1}`);
                  return (
                    <div
                      key={itemPath}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200/70 dark:border-slate-800">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                          <span className="font-mono-tabular text-slate-400 mr-1.5">{String(idx + 1).padStart(2, "0")}</span>
                          {summaryTitle}
                        </span>
                        <button
                          type="button"
                          title={t.removeItem}
                          onClick={() => setVal(value.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-2">
                        {Object.entries(obj).map(([subKey, subVal]) => (
                          <div key={`${itemPath}.${subKey}`} className="space-y-1">
                            {!Array.isArray(subVal) && (
                              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {labelForKey(subKey, lang)}
                              </label>
                            )}
                            {renderValue(
                              subKey,
                              subVal,
                              `${itemPath}.${subKey}`,
                              (nextSub) => {
                                const copy = [...value];
                                copy[idx] = { ...obj, [subKey]: nextSub };
                                setVal(copy);
                              },
                              itemSchema?.properties?.[subKey],
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                }

                return null;
              })}
            </div>
          )}
        </div>
      );
    }

    // Nested object field (e.g., strengths: { points: [...] })
    if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      return (
        <div className="space-y-2.5 pt-1">
          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{labelForKey(key, lang)}</div>
          <div className="space-y-2.5 pl-2.5 border-l border-slate-200 dark:border-slate-800">
            {Object.entries(obj).map(([subKey, subVal]) => (
              <div key={`${path}.${subKey}`} className="space-y-1">
                {!Array.isArray(subVal) && (
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {labelForKey(subKey, lang)}
                  </label>
                )}
                {renderValue(
                  subKey,
                  subVal,
                  `${path}.${subKey}`,
                  (nextSub) => setVal({ ...obj, [subKey]: nextSub }),
                  fieldSchema?.properties?.[subKey],
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-4">
      {Object.entries(parameters).map(([key, value]) => {
        const isContainer = Array.isArray(value) || (value !== null && typeof value === "object");
        return (
          <div key={key} className="space-y-1.5">
            {!isContainer && (
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                {labelForKey(key, lang)}
              </label>
            )}
            {renderValue(key, value, key, (next) => updateKey(key, next), schema?.properties?.[key])}
          </div>
        );
      })}
    </div>
  );
}
