import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  Download,
  ChevronDown,
  Copy,
  Check,
  Loader2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Bookmark,
  AlertTriangle,
  FileCode2,
  Sparkles,
  SlidersHorizontal,
  Image as ImageIcon,
  Shapes,
} from "lucide-react";
import {
  CjkFontId,
  CoreGroup,
  DesignDetail,
  DesignSummary,
  DiagramAppearance,
  DiagramStyle,
  HistoryEntry,
  InspectorTab,
  PALETTE_PRESETS,
  RenderResult,
  UiLang,
} from "./types";
import { COPY } from "./i18n";
import { VisualFormEditor } from "./components/VisualFormEditor";
import { AiGeneratorPanel } from "./components/AiGeneratorPanel";
import { HistoryView } from "./components/HistoryView";

const STORAGE_THEME_KEY = "kakusvg_theme_v1";
const STORAGE_LANG_KEY = "kakusvg_lang_v1";
const STORAGE_HISTORY_KEY = "kakusvg_history_v1";
const DEFAULT_DESIGN_ID = "architecture-layered-bands-logo-service-cards";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadSavedHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  // Theme & UI language
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });
  const [lang, setLang] = useState<UiLang>(() => {
    try {
      return localStorage.getItem(STORAGE_LANG_KEY) === "ja" ? "ja" : "zh";
    } catch {
      return "zh";
    }
  });
  const [activeView, setActiveView] = useState<"studio" | "history">("studio");
  const t = COPY[lang];

  // Sync dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? "dark" : "light");
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = lang === "ja" ? "ja" : "zh-CN";
    try {
      localStorage.setItem(STORAGE_LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Catalog state
  const [groups, setGroups] = useState<CoreGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<string>("architecture-flow");
  const [searchQuery, setSearchQuery] = useState("");
  const [designs, setDesigns] = useState<DesignSummary[]>([]);
  const [designsTotal, setDesignsTotal] = useState(0);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Active diagram document state
  const [activeDesignId, setActiveDesignId] = useState<string>(DEFAULT_DESIGN_ID);
  const [designDetail, setDesignDetail] = useState<DesignDetail | null>(null);
  const [parameters, setParameters] = useState<Record<string, unknown>>({});
  const [jsonText, setJsonText] = useState<string>("{}");
  const [jsonError, setJsonError] = useState<string | null>(null);

  // Style & typography controls
  const [diagramStyle, setDiagramStyle] = useState<DiagramStyle>("clean");
  const [diagramAppearance, setDiagramAppearance] = useState<DiagramAppearance>("light");
  const [transparentBg, setTransparentBg] = useState<boolean>(false);
  const [cjkFont, setCjkFont] = useState<CjkFontId>("noto-sans-sc");
  const [paletteId, setPaletteId] = useState<string>("default");
  const [zoom, setZoom] = useState<number>(100);
  const [fitMode, setFitMode] = useState<boolean>(true);

  // Render & export state
  const [renderResult, setRenderResult] = useState<RenderResult | null>(null);
  const [rendering, setRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>("form");

  // Export dropdown & toast
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingAction, setExportingAction] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  // Local history
  const [history, setHistory] = useState<HistoryEntry[]>(loadSavedHistory);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  const persistHistory = useCallback((next: HistoryEntry[]) => {
    const trimmed = next.slice(0, 20);
    setHistory(trimmed);
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(trimmed));
    } catch {
      // storage quota full: drop oldest entries
      try {
        localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(trimmed.slice(0, 8)));
      } catch {
        // ignore
      }
    }
  }, []);

  const activePalette = useMemo(
    () => PALETTE_PRESETS.find((p) => p.id === paletteId) ?? PALETTE_PRESETS[0],
    [paletteId],
  );

  // Close export dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // Load core groups on mount
  useEffect(() => {
    fetch("/api/presets")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.groups)) setGroups(data.groups);
      })
      .catch(() => {
        // fallback empty
      });
  }, []);

  // Load template catalog when group or search changes
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setCatalogLoading(true);
      try {
        const params = new URLSearchParams();
        if (searchQuery.trim()) {
          params.set("query", searchQuery.trim());
          params.set("limit", "40");
        } else {
          params.set("group", activeGroup);
          params.set("limit", "40");
        }
        const res = await fetch(`/api/designs?${params.toString()}`);
        const data = await res.json();
        if (!cancelled && res.ok) {
          setDesigns(data.designs ?? []);
          setDesignsTotal(data.total ?? 0);
        }
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    }, searchQuery.trim() ? 220 : 0);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [activeGroup, searchQuery]);

  // Load selected design detail + initial parameters
  const loadDesign = useCallback(
    async (designId: string, overrideParams?: Record<string, unknown>, preferredPresetLang?: UiLang) => {
      setActiveDesignId(designId);
      setRenderError(null);
      setJsonError(null);
      try {
        const res = await fetch(`/api/designs/${encodeURIComponent(designId)}`);
        const detail: DesignDetail = await res.json();
        if (!res.ok) throw new Error((detail as any).error || "Failed to load template");
        setDesignDetail(detail);

        const targetLang = preferredPresetLang ?? lang;
        const initialParams =
          overrideParams ??
          (detail.curated
            ? targetLang === "ja"
              ? detail.curated.jaParameters
              : detail.curated.zhParameters
            : detail.example);

        setParameters(initialParams);
        setJsonText(JSON.stringify(initialParams, null, 2));
      } catch (err: any) {
        setRenderError(err?.message || "Failed to load template");
      }
    },
    [lang],
  );

  // Load initial curated architecture diagram on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    loadDesign(DEFAULT_DESIGN_ID);
  }, [loadDesign]);

  // Trigger deterministic server-side CJK SVG render whenever parameters or styling change
  const renderSeqRef = useRef(0);
  useEffect(() => {
    if (!activeDesignId || Object.keys(parameters).length === 0) return;
    const seq = ++renderSeqRef.current;
    const timer = setTimeout(async () => {
      setRendering(true);
      setRenderError(null);
      try {
        const res = await fetch("/api/render", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            design: activeDesignId,
            parameters,
            font: cjkFont,
            style: diagramStyle,
            appearance: diagramAppearance,
            background: transparentBg ? "transparent" : undefined,
            palette: activePalette.colors,
          }),
        });
        const data = await res.json();
        if (seq !== renderSeqRef.current) return;
        if (!res.ok) {
          setRenderError(data.error || "Render error");
        } else {
          setRenderResult(data);
        }
      } catch (err: any) {
        if (seq === renderSeqRef.current) {
          setRenderError(err?.message || "Network error during render");
        }
      } finally {
        if (seq === renderSeqRef.current) setRendering(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [activeDesignId, parameters, cjkFont, diagramStyle, diagramAppearance, transparentBg, activePalette]);

  // Sync visual form edits -> parameters + JSON text
  const handleFormChange = useCallback((next: Record<string, unknown>) => {
    setParameters(next);
    setJsonText(JSON.stringify(next, null, 2));
    setJsonError(null);
  }, []);

  // Sync JSON text edits -> parameters
  const handleJsonChange = (raw: string) => {
    setJsonText(raw);
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        setJsonError(null);
        setParameters(parsed);
      } else {
        setJsonError(t.jsonInvalid);
      }
    } catch (err: any) {
      setJsonError(err?.message || t.jsonInvalid);
    }
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      setJsonText(JSON.stringify(parsed, null, 2));
      setJsonError(null);
    } catch (err: any) {
      setJsonError(err?.message || t.jsonInvalid);
    }
  };

  // Save current diagram snapshot to local history
  const saveToHistory = useCallback(
    (source: "manual" | "ai", override?: { designId: string; parameters: Record<string, unknown>; font: CjkFontId; svg: string; width: number; height: number }) => {
      const svg = override?.svg ?? renderResult?.svg;
      if (!svg) return;
      const dId = override?.designId ?? activeDesignId;
      const params = override?.parameters ?? parameters;
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        designId: dId,
        title: typeof params.title === "string" && params.title.trim() ? params.title.trim() : dId,
        style: diagramStyle,
        appearance: diagramAppearance,
        transparent: transparentBg,
        font: override?.font ?? cjkFont,
        paletteId,
        parameters: params,
        svg,
        width: override?.width ?? renderResult?.width ?? 0,
        height: override?.height ?? renderResult?.height ?? 0,
        updatedAt: Date.now(),
        source,
      };
      persistHistory([entry, ...history]);
      if (source === "manual") showToast(t.savedSnapshot);
    },
    [renderResult, activeDesignId, parameters, diagramStyle, diagramAppearance, transparentBg, cjkFont, paletteId, history, persistHistory, showToast, t.savedSnapshot],
  );

  // Export actions
  const handleExportSvgWoff2 = () => {
    if (!renderResult?.svg) return;
    const blob = new Blob([renderResult.svg], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, `${activeDesignId}-woff2.svg`);
    setExportMenuOpen(false);
    showToast(t.exportSvgWoff);
  };

  const handleExportSvgOutline = async () => {
    if (!renderResult?.svg || exportingAction) return;
    setExportingAction("outline");
    try {
      const res = await fetch("/api/export/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          svg: renderResult.svg,
          font: cjkFont,
          design: activeDesignId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Outline export failed");
      const blob = new Blob([data.svg], { type: "image/svg+xml;charset=utf-8" });
      downloadBlob(blob, `${activeDesignId}-outlined.svg`);
      setExportMenuOpen(false);
      showToast(`${t.exportSvgOutline} (${(data.byteSize / 1024).toFixed(0)} KB)`);
    } catch (err: any) {
      setRenderError(err?.message || "Outline export failed");
    } finally {
      setExportingAction(null);
    }
  };

  const handleExportPng = async (scale: 2 | 3) => {
    if (!activeDesignId || exportingAction) return;
    setExportingAction(`png-${scale}`);
    try {
      const res = await fetch("/api/export/png", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          design: activeDesignId,
          parameters,
          font: cjkFont,
          style: diagramStyle,
          appearance: diagramAppearance,
          background: transparentBg ? "transparent" : undefined,
          palette: activePalette.colors,
          scale,
        }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "PNG export failed");
      }
      const blob = await res.blob();
      downloadBlob(blob, `${activeDesignId}-${scale}x.png`);
      setExportMenuOpen(false);
      showToast(`PNG ${scale}x`);
    } catch (err: any) {
      setRenderError(err?.message || "PNG export failed");
    } finally {
      setExportingAction(null);
    }
  };

  const handleCopySvg = async () => {
    if (!renderResult?.svg) return;
    try {
      await navigator.clipboard.writeText(renderResult.svg);
      setCopied(true);
      setExportMenuOpen(false);
      showToast(t.copiedSvg);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast("Clipboard unavailable");
    }
  };

  const activeTitle = useMemo(() => {
    if (!designDetail) return activeDesignId;
    if (designDetail.curated) {
      return lang === "ja" ? designDetail.curated.jaTitle : designDetail.curated.zhTitle;
    }
    return designDetail.design.title;
  }, [designDetail, activeDesignId, lang]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] dark:bg-[#0B0F19] text-[#0F172A] dark:text-[#F1F5F9]">
      {/* Top Bar — Strict 3-Zone Single-Row Contract */}
      <header className="h-14 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 flex items-center justify-between gap-8 z-30">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveView("studio")}
          className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 hover:opacity-80 transition-opacity"
        >
          KakuSVG
        </button>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
          <button
            type="button"
            onClick={() => setActiveView("studio")}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === "studio"
                ? "border-blue-600 dark:border-blue-400 text-slate-900 dark:text-white"
                : "border-transparent hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {t.navStudio}
          </button>
          <button
            type="button"
            onClick={() => setActiveView("history")}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeView === "history"
                ? "border-blue-600 dark:border-blue-400 text-slate-900 dark:text-white"
                : "border-transparent hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            {t.navHistory}
            {history.length > 0 && (
              <span className="ml-1.5 font-mono-tabular text-xs text-slate-400">({history.length})</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setLang((prev) => (prev === "zh" ? "ja" : "zh"))}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {t.langSwitch}
          </button>
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {darkMode ? t.themeLight : t.themeDark}
          </button>
        </nav>

        {/* Zone 3: Single primary export action */}
        <div className="relative shrink-0" ref={exportMenuRef}>
          <button
            type="button"
            disabled={!renderResult?.svg || Boolean(exportingAction)}
            onClick={() => setExportMenuOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
          >
            {exportingAction ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>{exportingAction ? t.exporting : t.exportBtn}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </button>

          {exportMenuOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50">
              <button
                type="button"
                onClick={handleExportSvgWoff2}
                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-start gap-2.5"
              >
                <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.exportSvgWoff}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {t.exportSvgWoffDesc}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleExportSvgOutline}
                disabled={Boolean(exportingAction)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-start gap-2.5"
              >
                <Shapes className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.exportSvgOutline}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {t.exportSvgOutlineDesc}
                  </div>
                </div>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

              <button
                type="button"
                onClick={() => handleExportPng(2)}
                disabled={Boolean(exportingAction)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-start gap-2.5"
              >
                <ImageIcon className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.exportPng2x}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {t.exportPngDesc}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleExportPng(3)}
                disabled={Boolean(exportingAction)}
                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-center gap-2.5"
              >
                <ImageIcon className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{t.exportPng3x}</span>
              </button>

              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

              <button
                type="button"
                onClick={handleCopySvg}
                className="w-full text-left px-3.5 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors flex items-center gap-2.5"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {copied ? t.copiedSvg : t.copySvg}
                </span>
              </button>
            </div>
          )}
        </div>
      </header>

      {activeView === "history" ? (
        <div className="flex-1 overflow-y-auto">
          <HistoryView
            lang={lang}
            entries={history}
            onOpen={(entry) => {
              setDiagramStyle(entry.style);
              setDiagramAppearance(entry.appearance);
              setTransparentBg(entry.transparent);
              setCjkFont(entry.font);
              setPaletteId(entry.paletteId);
              loadDesign(entry.designId, entry.parameters);
              setActiveView("studio");
            }}
            onDelete={(id) => persistHistory(history.filter((e) => e.id !== id))}
            onClearAll={() => persistHistory([])}
            onBack={() => setActiveView("studio")}
          />
        </div>
      ) : (
        /* Main 3-Pane Studio Workspace */
        <div className="flex-1 flex flex-col lg:flex-row min-h-0 h-[calc(100vh-3.5rem)]">
          {/* Left Sidebar: Template Explorer */}
          <aside className="w-full lg:w-[276px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col min-h-0 max-h-[38vh] lg:max-h-none">
            <div className="p-3.5 space-y-2.5 border-b border-slate-200 dark:border-slate-800">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Priority Category Tabs */}
              <div className="flex flex-wrap gap-1">
                {groups.map((grp) => {
                  const isActive = !searchQuery.trim() && activeGroup === grp.id;
                  return (
                    <button
                      key={grp.id}
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveGroup(grp.id);
                      }}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                        isActive
                          ? "bg-slate-900 dark:bg-blue-600 text-white"
                          : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800"
                      }`}
                    >
                      {lang === "ja" ? grp.jaLabel : grp.zhLabel}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveGroup("all");
                  }}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
                    !searchQuery.trim() && activeGroup === "all"
                      ? "bg-slate-900 dark:bg-blue-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-800"
                  }`}
                >
                  {t.allTemplates}
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                <span>
                  {designsTotal} {t.templatesCount}
                </span>
                <span>1,073 total</span>
              </div>
            </div>

            {/* Template List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
              {catalogLoading ? (
                <div className="p-3.5 space-y-3">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <div key={i} className="space-y-1.5 animate-pulse">
                      <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                      <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/60" />
                    </div>
                  ))}
                </div>
              ) : designs.length === 0 ? (
                <div className="p-6 text-center space-y-2.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{t.noTemplates}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setActiveGroup("architecture-flow");
                    }}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {t.resetSearch}
                  </button>
                </div>
              ) : (
                designs.map((d) => {
                  const selected = d.id === activeDesignId;
                  const displayTitle = (lang === "ja" ? d.jaTitle : d.zhTitle) || d.title;
                  const displayDesc = (lang === "ja" ? d.jaDescription : d.zhDescription) || d.description;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => loadDesign(d.id)}
                      className={`w-full text-left px-3.5 py-3 transition-colors ${
                        selected
                          ? "bg-blue-50/90 dark:bg-blue-950/40"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold truncate ${
                          selected
                            ? "text-blue-700 dark:text-blue-300"
                            : "text-slate-900 dark:text-slate-100"
                        }`}
                      >
                        {displayTitle}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                        {displayDesc}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1.5 text-[10px] text-slate-400 dark:text-slate-500">
                        <span className="truncate">{d.categories.slice(0, 2).join(" / ")}</span>
                        {d.hasCjkPreset && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">
                              {t.cjkReady}
                            </span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Center Stage: Style Toolbar + Interactive SVG Canvas */}
          <section className="flex-1 flex flex-col min-w-0 min-h-0">
            {/* Compact Style & Typography Toolbar */}
            <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                {/* Style Preset */}
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  {(
                    [
                      ["clean", t.styleClean],
                      ["mono", t.styleMono],
                      ["color", t.styleColor],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDiagramStyle(val)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        diagramStyle === val
                          ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                {/* Diagram Appearance / Background */}
                <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setDiagramAppearance("light");
                      setTransparentBg(false);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      diagramAppearance === "light" && !transparentBg
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {t.bgLight}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDiagramAppearance("dark");
                      setTransparentBg(false);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      diagramAppearance === "dark" && !transparentBg
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {t.bgDark}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTransparentBg((v) => !v)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      transparentBg
                        ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                    }`}
                  >
                    {t.bgTransparent}
                  </button>
                </div>

                {/* CJK Font Priority Selector */}
                <select
                  aria-label="CJK Font Priority"
                  value={cjkFont}
                  onChange={(e) => setCjkFont(e.target.value as CjkFontId)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="noto-sans-sc">{t.fontSc}</option>
                  <option value="noto-sans-jp">{t.fontJp}</option>
                </select>
              </div>

              {/* Palette Swatches */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">{t.paletteLabel}</span>
                {PALETTE_PRESETS.map((pal) => {
                  const selected = pal.id === paletteId;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      title={lang === "ja" ? pal.jaName : pal.zhName}
                      onClick={() => setPaletteId(pal.id)}
                      className={`p-1 rounded-md border transition-colors ${
                        selected
                          ? "border-blue-600 dark:border-blue-400 bg-blue-50/70 dark:bg-blue-950/50"
                          : "border-slate-200 dark:border-slate-700 hover:border-slate-400"
                      }`}
                    >
                      <span className="flex items-center gap-0.5">
                        {pal.swatches.slice(0, 3).map((hex) => (
                          <span
                            key={hex}
                            className="w-2.5 h-2.5 rounded-xs"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Canvas Viewport */}
            <div className="flex-1 relative overflow-auto canvas-dot-grid flex flex-col min-h-0">
              {/* Preset Language Switcher + Zoom Controls Overlay */}
              <div className="sticky top-0 left-0 right-0 z-10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="flex items-center gap-1.5 pointer-events-auto">
                  {designDetail?.curated && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setCjkFont("noto-sans-sc");
                          handleFormChange(designDetail.curated!.zhParameters);
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors whitespace-nowrap"
                      >
                        {t.loadZhExample}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCjkFont("noto-sans-jp");
                          handleFormChange(designDetail.curated!.jaParameters);
                        }}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-700 dark:text-slate-200 hover:border-blue-500 transition-colors whitespace-nowrap"
                      >
                        {t.loadJaExample}
                      </button>
                    </>
                  )}
                  {designDetail && (
                    <button
                      type="button"
                      onClick={() => handleFormChange(designDetail.example)}
                      className="px-2.5 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap"
                    >
                      {t.loadEnExample}
                    </button>
                  )}
                </div>

                <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-0.5 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setFitMode(false);
                      setZoom((z) => Math.max(40, z - 15));
                    }}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                    aria-label="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-[11px] font-mono-tabular text-slate-700 dark:text-slate-200 min-w-[3.2rem] text-center">
                    {fitMode ? t.zoomFit : `${zoom}%`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFitMode(false);
                      setZoom((z) => Math.min(200, z + 15));
                    }}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                    aria-label="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFitMode(true);
                      setZoom(100);
                    }}
                    className="p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-colors"
                    aria-label="Fit canvas"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Render Error Callout */}
              {renderError && (
                <div className="mx-6 mb-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <div>
                      <div className="font-semibold">{t.renderErrorTitle}</div>
                      <p className="mt-0.5 font-mono-tabular text-[11px] break-all">{renderError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectorTab("ai")}
                    className="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium transition-colors"
                  >
                    {t.aiFixBtn}
                  </button>
                </div>
              )}

              {/* Artboard Preview */}
              <div className="flex-1 flex items-center justify-center p-6 pt-2">
                {renderResult?.svg ? (
                  <div
                    className={`relative rounded-xl border border-slate-200 dark:border-slate-800 transition-opacity duration-150 ${
                      rendering ? "opacity-60" : "opacity-100"
                    } ${
                      transparentBg
                        ? "canvas-checkerboard"
                        : diagramAppearance === "dark"
                          ? "bg-[#0f172a]"
                          : "bg-white"
                    }`}
                    style={
                      fitMode
                        ? { maxWidth: "100%", maxHeight: "100%" }
                        : { width: `${Math.round((renderResult.width * zoom) / 100)}px` }
                    }
                  >
                    <div
                      className="svg-preview-container p-2"
                      dangerouslySetInnerHTML={{ __html: renderResult.svg }}
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Rendering CJK SVG…</span>
                  </div>
                )}
              </div>
            </div>

            {/* Clean Bottom Action & Real Metadata Strip */}
            <div className="shrink-0 h-10 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 flex items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
                <span className="font-sans font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px]">
                  {activeTitle}
                </span>
                {renderResult && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {renderResult.width} × {renderResult.height} px
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{((renderResult.byteSize ?? renderResult.svg.length) / 1024).toFixed(1)} KB</span>
                    <span aria-hidden="true">·</span>
                    <span>{t.woffMeta}</span>
                  </>
                )}
                {rendering && <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-blue-400 ml-1" />}
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => saveToHistory("manual")}
                  disabled={!renderResult?.svg}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 whitespace-nowrap transition-colors"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  {t.saveSnapshot}
                </button>
                <button
                  type="button"
                  onClick={handleExportSvgOutline}
                  disabled={!renderResult?.svg || Boolean(exportingAction)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 whitespace-nowrap transition-colors"
                >
                  <Shapes className="w-3.5 h-3.5" />
                  {t.outlineQuickBtn}
                </button>
                <button
                  type="button"
                  onClick={handleCopySvg}
                  disabled={!renderResult?.svg}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 disabled:opacity-40 whitespace-nowrap transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? t.copiedSvg : t.copySvg}
                </button>
              </div>
            </div>
          </section>

          {/* Right Inspector: Visual Form / JSON Editor / Gemini AI Generator */}
          <aside className="w-full lg:w-[376px] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col min-h-0">
            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setInspectorTab("form")}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    inspectorTab === "form"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {t.tabForm}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("json")}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    inspectorTab === "json"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  {t.tabJson}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("ai")}
                  className={`inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    inspectorTab === "ai"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {t.tabAi}
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 min-h-0">
              {inspectorTab === "form" && (
                <VisualFormEditor
                  parameters={parameters}
                  schema={designDetail?.parameterSchema}
                  lang={lang}
                  onChange={handleFormChange}
                />
              )}

              {inspectorTab === "json" && (
                <div className="h-full flex flex-col space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 font-mono-tabular">
                      parameters.json
                    </span>
                    <button
                      type="button"
                      onClick={handleFormatJson}
                      className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      {t.formatJson}
                    </button>
                  </div>
                  {jsonError && (
                    <div className="rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-2.5 py-1.5 text-[11px] font-mono-tabular text-red-700 dark:text-red-300">
                      {jsonError}
                    </div>
                  )}
                  <textarea
                    value={jsonText}
                    onChange={(e) => handleJsonChange(e.target.value)}
                    spellCheck={false}
                    className="flex-1 min-h-[420px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs leading-relaxed font-mono-tabular text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                  />
                </div>
              )}

              {inspectorTab === "ai" && (
                <AiGeneratorPanel
                  lang={lang}
                  currentDesignId={activeDesignId}
                  currentDesignTitle={activeTitle}
                  style={diagramStyle}
                  appearance={diagramAppearance}
                  transparent={transparentBg}
                  palette={activePalette.colors}
                  onGenerated={(res) => {
                    setCjkFont(res.font);
                    setActiveDesignId(res.designId);
                    setParameters(res.parameters);
                    setJsonText(JSON.stringify(res.parameters, null, 2));
                    setRenderResult({
                      svg: res.svg,
                      width: res.width,
                      height: res.height,
                      design: res.designId,
                      title: String(res.parameters.title ?? ""),
                      byteSize: new Blob([res.svg]).size,
                    });
                    setRenderError(null);
                    // Refresh designDetail schema for the newly picked template
                    fetch(`/api/designs/${encodeURIComponent(res.designId)}`)
                      .then((r) => r.json())
                      .then((d) => {
                        if (d?.design) setDesignDetail(d);
                      })
                      .catch(() => {});
                    saveToHistory("ai", {
                      designId: res.designId,
                      parameters: res.parameters,
                      font: res.font,
                      svg: res.svg,
                      width: res.width,
                      height: res.height,
                    });
                  }}
                />
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Subtle Bottom-Right Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
