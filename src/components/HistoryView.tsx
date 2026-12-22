import React from "react";
import { ArrowLeft, Trash2, FolderOpen } from "lucide-react";
import { HistoryEntry, UiLang } from "../types";
import { COPY } from "../i18n";

interface HistoryViewProps {
  lang: UiLang;
  entries: HistoryEntry[];
  onOpen: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onBack: () => void;
}

function formatDate(ts: number, lang: UiLang): string {
  return new Intl.DateTimeFormat(lang === "ja" ? "ja-JP" : "zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

export function HistoryView({ lang, entries, onOpen, onDelete, onClearAll, onBack }: HistoryViewProps) {
  const t = COPY[lang];

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{t.historyTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.historySubtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
            >
              {t.historyClearAll}
            </button>
          )}
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-white transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t.backToStudio}
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-20 px-6 text-center space-y-3">
          <FolderOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">{t.historyEmpty}</div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">{t.historyEmptyHint}</p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              {t.backToStudio}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {entries.map((entry) => (
            <article
              key={entry.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => onOpen(entry)}
                className="aspect-[16/10] w-full bg-slate-50 dark:bg-slate-950 p-4 flex items-center justify-center overflow-hidden border-b border-slate-200 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-900 transition-colors"
              >
                <div
                  className="w-full h-full flex items-center justify-center [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:h-auto"
                  dangerouslySetInnerHTML={{ __html: entry.svg }}
                />
              </button>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {entry.title || entry.designId}
                  </h2>
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                    <span>{formatDate(entry.updatedAt, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {entry.width} × {entry.height}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.source === "ai" ? "AI" : entry.font === "noto-sans-jp" ? "JP" : "SC"}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpen(entry)}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {t.historyOpen}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry.id)}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {t.historyDelete}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
