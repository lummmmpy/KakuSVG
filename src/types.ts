export type UiLang = "zh" | "ja";
export type DiagramStyle = "clean" | "mono" | "color";
export type DiagramAppearance = "light" | "dark";
export type CjkFontId = "noto-sans-sc" | "noto-sans-jp";
export type InspectorTab = "form" | "json" | "ai";

export interface CoreGroup {
  id: string;
  zhLabel: string;
  jaLabel: string;
  categories: string[];
  featuredDesignIds: string[];
}

export interface DesignSummary {
  id: string;
  title: string;
  description: string;
  usageNote?: string;
  categories: string[];
  zhTitle?: string;
  jaTitle?: string;
  zhDescription?: string;
  jaDescription?: string;
  hasCjkPreset?: boolean;
}

export interface DesignDetail {
  design: DesignSummary & {
    options?: Record<string, any>;
  };
  parameterSchema: Record<string, any>;
  guidance?: string;
  example: Record<string, unknown>;
  curated: {
    zhTitle: string;
    jaTitle: string;
    zhDescription: string;
    jaDescription: string;
    zhParameters: Record<string, unknown>;
    jaParameters: Record<string, unknown>;
  } | null;
}

export interface RenderResult {
  svg: string;
  width: number;
  height: number;
  design: string;
  title: string;
  repairs?: string[];
  fontFaceCount?: number;
  byteSize?: number;
}

export interface PalettePreset {
  id: string;
  zhName: string;
  jaName: string;
  colors?: string[];
  swatches: string[];
}

export interface HistoryEntry {
  id: string;
  designId: string;
  title: string;
  style: DiagramStyle;
  appearance: DiagramAppearance;
  transparent: boolean;
  font: CjkFontId;
  paletteId: string;
  parameters: Record<string, unknown>;
  svg: string;
  width: number;
  height: number;
  updatedAt: number;
  source: "manual" | "ai";
}

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: "default",
    zhName: "模板默认",
    jaName: "デフォルト",
    swatches: ["#2563EB", "#0EA5E9", "#10B981", "#F59E0B"],
  },
  {
    id: "indigo-slate",
    zhName: "靛蓝商务",
    jaName: "インディゴ",
    colors: ["#2563EB", "#4F46E5", "#0EA5E9", "#14B8A6", "#64748B"],
    swatches: ["#2563EB", "#4F46E5", "#0EA5E9", "#14B8A6"],
  },
  {
    id: "emerald-teal",
    zhName: "森青翠绿",
    jaName: "エメラルド",
    colors: ["#059669", "#0D9488", "#0284C7", "#65A30D", "#475569"],
    swatches: ["#059669", "#0D9488", "#0284C7", "#65A30D"],
  },
  {
    id: "crimson-amber",
    zhName: "绯红暖琥珀",
    jaName: "クリムゾン",
    colors: ["#DC2626", "#EA580C", "#D97706", "#7C3AED", "#334155"],
    swatches: ["#DC2626", "#EA580C", "#D97706", "#7C3AED"],
  },
  {
    id: "sakura-sumi",
    zhName: "和风绯墨",
    jaName: "和風スミ",
    colors: ["#BE185D", "#4338CA", "#0F766E", "#B45309", "#334155"],
    swatches: ["#BE185D", "#4338CA", "#0F766E", "#B45309"],
  },
  {
    id: "graphite",
    zhName: "极简石墨",
    jaName: "グラファイト",
    colors: ["#0F172A", "#334155", "#475569", "#64748B", "#94A3B8"],
    swatches: ["#0F172A", "#334155", "#475569", "#94A3B8"],
  },
];
