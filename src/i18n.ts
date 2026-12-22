import { UiLang } from "./types";

export const COPY: Record<
  UiLang,
  {
    navStudio: string;
    navHistory: string;
    themeLight: string;
    themeDark: string;
    langSwitch: string;
    exportBtn: string;
    exportSvgWoff: string;
    exportSvgWoffDesc: string;
    exportSvgOutline: string;
    exportSvgOutlineDesc: string;
    exportPng2x: string;
    exportPng3x: string;
    exportPngDesc: string;
    copySvg: string;
    copiedSvg: string;
    exporting: string;
    searchPlaceholder: string;
    allTemplates: string;
    templatesCount: string;
    cjkReady: string;
    noTemplates: string;
    resetSearch: string;
    styleClean: string;
    styleMono: string;
    styleColor: string;
    bgLight: string;
    bgDark: string;
    bgTransparent: string;
    fontSc: string;
    fontJp: string;
    paletteLabel: string;
    loadZhExample: string;
    loadJaExample: string;
    loadEnExample: string;
    zoomFit: string;
    tabForm: string;
    tabJson: string;
    tabAi: string;
    addItem: string;
    removeItem: string;
    pickIcon: string;
    iconSearchPlaceholder: string;
    formatJson: string;
    applyJson: string;
    jsonInvalid: string;
    renderErrorTitle: string;
    aiFixBtn: string;
    aiPromptLabel: string;
    aiPromptPlaceholder: string;
    aiModeAuto: string;
    aiModeCurrent: string;
    aiLangAuto: string;
    aiLangZh: string;
    aiLangJa: string;
    aiGenerateBtn: string;
    aiGenerating: string;
    aiQuickExamples: string;
    aiRepairedNotice: string;
    historyTitle: string;
    historySubtitle: string;
    historyEmpty: string;
    historyEmptyHint: string;
    historyOpen: string;
    historyDelete: string;
    historyClearAll: string;
    backToStudio: string;
    saveSnapshot: string;
    savedSnapshot: string;
    woffMeta: string;
    outlineQuickBtn: string;
  }
> = {
  zh: {
    navStudio: "工作室",
    navHistory: "历史记录",
    themeLight: "浅色界面",
    themeDark: "深色界面",
    langSwitch: "日本語",
    exportBtn: "导出图表",
    exportSvgWoff: "SVG（内嵌 WOFF2 字形子集）",
    exportSvgWoffDesc: "体积小巧、保留可选中文本，适合网页与文档",
    exportSvgOutline: "SVG（文字转路径 Outline）",
    exportSvgOutlineDesc: "纯矢量路径零字体依赖，导入 Figma / PPT / Keynote 100% 不乱码",
    exportPng2x: "高清 PNG（2x 服务端光栅化）",
    exportPng3x: "超清 PNG（3x 服务端光栅化）",
    exportPngDesc: "服务端矢量路径光栅化，Safari 等全浏览器字距一致",
    copySvg: "复制 SVG 源码",
    copiedSvg: "已复制 SVG 代码",
    exporting: "正在导出…",
    searchPlaceholder: "搜索 1,073 套模板（支持中/日/英）",
    allTemplates: "全部模板",
    templatesCount: "套模板",
    cjkReady: "含中日示例",
    noTemplates: "未找到匹配的图表模板",
    resetSearch: "重置筛选",
    styleClean: "极简",
    styleMono: "单色",
    styleColor: "多彩",
    bgLight: "浅色底",
    bgDark: "深色底",
    bgTransparent: "透明底",
    fontSc: "Noto Sans SC（中文优先）",
    fontJp: "Noto Sans JP（日文优先）",
    paletteLabel: "配色",
    loadZhExample: "中文示例",
    loadJaExample: "日文示例",
    loadEnExample: "原版示例",
    zoomFit: "适应",
    tabForm: "可视化表单",
    tabJson: "JSON 代码",
    tabAi: "AI 生成",
    addItem: "新增条目",
    removeItem: "删除",
    pickIcon: "选图标",
    iconSearchPlaceholder: "搜索图标（如 server、rocket、react）",
    formatJson: "格式化",
    applyJson: "立即应用",
    jsonInvalid: "JSON 语法有误",
    renderErrorTitle: "排版或参数校验未通过",
    aiFixBtn: "请 AI 自动精简修复",
    aiPromptLabel: "用中文或日文描述你想生成的图表",
    aiPromptPlaceholder: "例如：画一个跨境电商微服务架构图，包含小程序、Web端、API网关、订单服务、支付结算、库存中心、PostgreSQL与Redis…",
    aiModeAuto: "自动匹配最佳模板",
    aiModeCurrent: "填充当前选中模板",
    aiLangAuto: "自动语言",
    aiLangZh: "简体中文",
    aiLangJa: "日本語",
    aiGenerateBtn: "生成矢量图表",
    aiGenerating: "正在匹配模板并排版渲染…",
    aiQuickExamples: "快捷灵感示例",
    aiRepairedNotice: "已自动精简超宽文案并完成二次校验",
    historyTitle: "本地历史记录",
    historySubtitle: "最近保存或 AI 生成的图表草稿保存在当前浏览器本地，点击即可恢复编辑。",
    historyEmpty: "暂无已保存的图表记录",
    historyEmptyHint: "在工作室点击「保存快照」或使用 AI 生成图表后，记录会自动出现在这里。",
    historyOpen: "恢复到工作室",
    historyDelete: "删除",
    historyClearAll: "清空历史",
    backToStudio: "返回工作室",
    saveSnapshot: "保存快照",
    savedSnapshot: "已保存到历史记录",
    woffMeta: "WOFF2 子集",
    outlineQuickBtn: "转路径 SVG",
  },
  ja: {
    navStudio: "スタジオ",
    navHistory: "履歴",
    themeLight: "ライト",
    themeDark: "ダーク",
    langSwitch: "中文",
    exportBtn: "書き出し",
    exportSvgWoff: "SVG（WOFF2 サブセット埋込）",
    exportSvgWoffDesc: "軽量でテキスト選択可能。Web・技術文書に最適",
    exportSvgOutline: "SVG（文字アウトライン変換）",
    exportSvgOutlineDesc: "フォント非依存のパス出力。Figma / PPT / Keynote で文字化けゼロ",
    exportPng2x: "高解像度 PNG（2x サーバー生成）",
    exportPng3x: "超高解像度 PNG（3x サーバー生成）",
    exportPngDesc: "アウトライン後にサーバーで描画。Safari でも完全一致",
    copySvg: "SVG コードをコピー",
    copiedSvg: "SVG をコピーしました",
    exporting: "書き出し中…",
    searchPlaceholder: "1,073 テンプレートを検索（日・中・英）",
    allTemplates: "すべて",
    templatesCount: "件",
    cjkReady: "日中サンプル付",
    noTemplates: "一致するテンプレートが見つかりません",
    resetSearch: "条件をリセット",
    styleClean: "クリーン",
    styleMono: "モノクロ",
    styleColor: "カラー",
    bgLight: "ライト背景",
    bgDark: "ダーク背景",
    bgTransparent: "透過背景",
    fontSc: "Noto Sans SC（中国語優先）",
    fontJp: "Noto Sans JP（日本語優先）",
    paletteLabel: "配色",
    loadZhExample: "中国語例",
    loadJaExample: "日本語例",
    loadEnExample: "英語原本",
    zoomFit: "全体表示",
    tabForm: "フォーム編集",
    tabJson: "JSON 編集",
    tabAi: "AI 生成",
    addItem: "項目を追加",
    removeItem: "削除",
    pickIcon: "アイコン",
    iconSearchPlaceholder: "アイコン検索（server, rocket, react など）",
    formatJson: "整形",
    applyJson: "反映",
    jsonInvalid: "JSON 構文エラー",
    renderErrorTitle: "レイアウト・パラメータ検証エラー",
    aiFixBtn: "AI で自動調整する",
    aiPromptLabel: "作成したい図表の内容を日本語または中国語で入力",
    aiPromptPlaceholder: "例：2026年Q1〜Q4の新規SaaS開発ロードマップ。モバイル・基盤・グロースの3チーム構成で主要施策を整理して…",
    aiModeAuto: "最適なテンプレートを自動選択",
    aiModeCurrent: "現在のテンプレートに流し込む",
    aiLangAuto: "言語自動判定",
    aiLangZh: "簡体字中国語",
    aiLangJa: "日本語",
    aiGenerateBtn: "図表を生成する",
    aiGenerating: "テンプレート選定とレイアウト描画中…",
    aiQuickExamples: "サンプルプロンプト",
    aiRepairedNotice: "溢れたテキストを自動調整して再描画しました",
    historyTitle: "ローカル履歴",
    historySubtitle: "保存したスナップショットや AI 生成の図表はこのブラウザに保存されます。",
    historyEmpty: "保存された履歴はまだありません",
    historyEmptyHint: "スタジオで「スナップショット保存」または AI 生成を行うとここに表示されます。",
    historyOpen: "スタジオで開く",
    historyDelete: "削除",
    historyClearAll: "すべて削除",
    backToStudio: "スタジオへ戻る",
    saveSnapshot: "履歴保存",
    savedSnapshot: "履歴に保存しました",
    woffMeta: "WOFF2 埋込",
    outlineQuickBtn: "アウトライン SVG",
  },
};
