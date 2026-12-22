import React, { useState } from "react";
import { Wand2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { DiagramAppearance, DiagramStyle, UiLang } from "../types";
import { COPY } from "../i18n";

interface AiGeneratorPanelProps {
  lang: UiLang;
  currentDesignId: string;
  currentDesignTitle: string;
  style: DiagramStyle;
  appearance: DiagramAppearance;
  transparent: boolean;
  palette?: string[];
  onGenerated: (result: {
    designId: string;
    parameters: Record<string, unknown>;
    font: "noto-sans-sc" | "noto-sans-jp";
    svg: string;
    width: number;
    height: number;
    rationale: string;
    repaired: boolean;
  }) => void;
}

const QUICK_PROMPTS = [
  {
    lang: "zh" as const,
    label: "跨境电商微服务架构（中文）",
    prompt: "画一个高可用跨境电商微服务架构图，分客户端、网关层、核心业务层和数据层，包含Web前端、小程序、API网关、订单服务、支付结算、库存服务、PostgreSQL和Redis缓存。",
  },
  {
    lang: "ja" as const,
    label: "SaaS 2026 四半期ロードマップ（日本語）",
    prompt: "2026年Q1〜Q4の新規SaaSプロダクト開発ロードマップを作成。モバイル・基盤・グロースの3チーム構成で、オフライン同期、API v2、SSO認証、紹介プログラムなどを配置して。",
  },
  {
    lang: "zh" as const,
    label: "AI 编程助手 SWOT 战略分析（中文）",
    prompt: "帮我做一份企业级 AI 编程助手产品的 SWOT 四象限分析，每个象限包含 3 条精炼有力的要点。",
  },
  {
    lang: "ja" as const,
    label: "B2B SaaS 転換ファネル（日本語）",
    prompt: "B2B SaaS のマーケティングから有料契約までの4段階コンバージョンファネルを作成。訪問者 52,000、資料請求 4,100、トライアル開始 1,350、本契約 390 の数値付きで。",
  },
];

export function AiGeneratorPanel({
  lang,
  currentDesignId,
  currentDesignTitle,
  style,
  appearance,
  transparent,
  palette,
  onGenerated,
}: AiGeneratorPanelProps) {
  const t = COPY[lang];
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<"auto" | "current">("auto");
  const [targetLanguage, setTargetLanguage] = useState<"auto" | "zh" | "ja">("auto");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastInfo, setLastInfo] = useState<{ rationale: string; repaired: boolean; model: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          mode,
          currentDesignId,
          targetLanguage,
          style,
          appearance,
          background: transparent ? "transparent" : undefined,
          palette,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "AI generation failed");
      }
      setLastInfo({
        rationale: data.rationale,
        repaired: Boolean(data.repaired),
        model: data.model,
      });
      onGenerated({
        designId: data.designId,
        parameters: data.parameters,
        font: data.font === "noto-sans-jp" ? "noto-sans-jp" : "noto-sans-sc",
        svg: data.svg,
        width: data.width,
        height: data.height,
        rationale: data.rationale,
        repaired: Boolean(data.repaired),
      });
    } catch (err: any) {
      setError(err?.message || "AI generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
            {t.aiPromptLabel}
          </label>
          <textarea
            rows={5}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t.aiPromptPlaceholder}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs leading-relaxed text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-y"
          />
        </div>

        {/* Mode selector */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMode("auto")}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
              mode === "auto"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t.aiModeAuto}
          </button>
          <button
            type="button"
            onClick={() => setMode("current")}
            className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
              mode === "current"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            {t.aiModeCurrent}
          </button>
        </div>

        {mode === "current" && (
          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {currentDesignTitle} · <span className="font-mono-tabular">{currentDesignId}</span>
          </p>
        )}

        {/* Language selector */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          {(
            [
              ["auto", t.aiLangAuto],
              ["zh", t.aiLangZh],
              ["ja", t.aiLangJa],
            ] as const
          ).map(([val, lbl]) => (
            <button
              key={val}
              type="button"
              onClick={() => setTargetLanguage(val)}
              className={`flex-1 px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                targetLanguage === val
                  ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t.aiGenerating}
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4" />
              {t.aiGenerateBtn}
            </>
          )}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <p className="leading-relaxed break-words">{error}</p>
        </div>
      )}

      {lastInfo && !error && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/80 dark:bg-emerald-950/30 p-3 space-y-1 text-xs text-emerald-800 dark:text-emerald-300">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{lastInfo.rationale}</p>
          </div>
          {lastInfo.repaired && (
            <p className="pl-6 text-[11px] text-emerald-700/80 dark:text-emerald-400/80">{t.aiRepairedNotice}</p>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{t.aiQuickExamples}</div>
        <div className="space-y-1.5">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                setPrompt(item.prompt);
                setTargetLanguage(item.lang);
              }}
              className="w-full text-left rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-blue-400 dark:hover:border-blue-600 px-3 py-2 transition-colors"
            >
              <div className="text-xs font-medium text-slate-800 dark:text-slate-200">{item.label}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                {item.prompt}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
