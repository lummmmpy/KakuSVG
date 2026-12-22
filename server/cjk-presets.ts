export interface CoreCategoryGroup {
  id: string;
  zhLabel: string;
  jaLabel: string;
  categories: string[];
  featuredDesignIds: string[];
}

export interface CuratedPreset {
  designId: string;
  group: string;
  zhTitle: string;
  jaTitle: string;
  zhDescription: string;
  jaDescription: string;
  zhParameters: Record<string, unknown>;
  jaParameters: Record<string, unknown>;
}

export const CORE_CATEGORY_GROUPS: CoreCategoryGroup[] = [
  {
    id: "architecture-flow",
    zhLabel: "架构与流程",
    jaLabel: "構成図・フロー",
    categories: ["architecture", "flowchart", "process"],
    featuredDesignIds: [
      "architecture-layered-bands-logo-service-cards",
      "flowchart-horizontal-icon-steps-side-branches",
      "architecture-dependency-graph-labeled-links-logo-nodes",
    ],
  },
  {
    id: "timeline-roadmap",
    zhLabel: "时间轴与路线图",
    jaLabel: "年表・ロードマップ",
    categories: ["timeline", "roadmap"],
    featuredDesignIds: [
      "timeline-zigzag-icon-cards",
      "roadmap-swimlanes-period-columns-bars",
      "gantt-phase-summary-bars-task-progress-fills-current-period",
    ],
  },
  {
    id: "comparison-swot",
    zhLabel: "对比、矩阵与 SWOT",
    jaLabel: "比較・マトリクス",
    categories: ["comparison", "swot", "matrix", "table"],
    featuredDesignIds: [
      "swot-quadrant-letter-badges-bullets",
      "versus-top-icon-tinted-checklist",
      "matrix-priority-quadrants-task-pills",
    ],
  },
  {
    id: "funnel-cycle-tree",
    zhLabel: "漏斗、循环与树状图",
    jaLabel: "ファネル・循環・ツリー",
    categories: ["funnel", "cycle", "tree", "org-chart", "mind-map"],
    featuredDesignIds: [
      "funnel-stacked-right-callouts",
      "cycle-ring-icon-nodes-outer-labels",
      "tree-left-right-curved-links-leaf-pills",
    ],
  },
];

// Maps Chinese & Japanese search keywords to English template search keywords
export const CJK_QUERY_ALIASES: Array<[RegExp, string]> = [
  [/架构|系统架构|微服务|云原生|アーキテクチャ|構成図|システム構成/, "architecture"],
  [/流程|审批|步骤|フローチャート|フロー|プロセス|手順/, "flowchart process"],
  [/时间轴|时间线|里程碑|タイムライン|年表|マイルストーン/, "timeline"],
  [/路线图|甘特|排期|计划|ロードマップ|ガント|スケジュール/, "roadmap gantt"],
  [/对比|比较|优缺点|比較|対比|バーサス/, "comparison versus"],
  [/矩阵|四象限|优先级|マトリクス|象限|優先度/, "matrix quadrant"],
  [/swot|优势劣势|強み|弱み/i, "swot"],
  [/漏斗|转化|ファネル|コンバージョン/, "funnel"],
  [/循环|闭环|生命周期|サイクル|循環|ループ/, "cycle"],
  [/树状|层级|组织架构|思维导图|ツリー|階層|組織図|マインドマップ/, "tree org-chart mind-map"],
  [/金字塔|分层|ピラミッド|レイヤー/, "pyramid layers"],
  [/韦恩|交集|ベン図/, "venn"],
  [/表格|定价|价格表|テーブル|料金表|プラン/, "table pricing"],
  [/数据|图表|统计|柱状|折线|チャート|グラフ|統計/, "chart stats"],
  [/旅程|用户体验|ジャーニー|顧客体験/, "journey"],
];

export function translateCjkSearchQuery(rawQuery: string): string {
  const trimmed = rawQuery.trim();
  if (!trimmed) return "";
  const extra: string[] = [];
  for (const [pattern, mapped] of CJK_QUERY_ALIASES) {
    if (pattern.test(trimmed)) {
      extra.push(mapped);
    }
  }
  const strippedCjk = trimmed.replace(/[\u2E80-\u9FFF\u3040-\u30FF\uFF00-\uFFEF]+/g, " ").trim();
  return [...new Set([strippedCjk, ...extra].filter(Boolean))].join(" ").trim() || trimmed;
}

export const CURATED_PRESETS: CuratedPreset[] = [
  {
    designId: "architecture-layered-bands-logo-service-cards",
    group: "architecture-flow",
    zhTitle: "分层微服务架构图",
    jaTitle: "レイヤー別システム構成図",
    zhDescription: "四层架构带宽连线与彩色技术栈图标",
    jaDescription: "4層構成とブランドアイコン付きのサービス構成図",
    zhParameters: {
      title: "高可用云原生平台架构",
      layers: [{ name: "客户端" }, { name: "边缘网关" }, { name: "核心服务" }, { name: "数据存储" }],
      nodes: [
        { id: "web", label: "Web 工作台", description: "React 实时交互前端", icon: "thesvg-color:react-light", layer: "客户端" },
        { id: "mobile", label: "移动端 App", description: "iOS / Android 客户端", icon: "tabler:device-mobile", layer: "客户端" },
        { id: "gw", label: "API 网关", description: "统一鉴权、限流与灰度", icon: "tabler:shield-lock", layer: "边缘网关" },
        { id: "auth", label: "身份认证", description: "SSO 单点登录与权限", icon: "tabler:key", layer: "核心服务" },
        { id: "order", label: "业务引擎", description: "分布式编排与事件驱动", icon: "tabler:server-cog", layer: "核心服务" },
        { id: "worker", label: "异步任务", description: "报表导出与消息推送", icon: "tabler:bolt", layer: "核心服务" },
        { id: "pg", label: "PostgreSQL", description: "主从读写分离主库", icon: "thesvg-color:postgresql", layer: "数据存储" },
        { id: "redis", label: "Redis 集群", description: "热点缓存与任务队列", icon: "thesvg-color:redis", layer: "数据存储" },
      ],
      edges: [
        { from: "web", to: "gw" },
        { from: "mobile", to: "gw" },
        { from: "gw", to: "auth" },
        { from: "gw", to: "order" },
        { from: "order", to: "pg" },
        { from: "order", to: "redis" },
        { from: "worker", to: "redis" },
        { from: "worker", to: "pg" },
      ],
    },
    jaParameters: {
      title: "クラウドネイティブ基盤アーキテクチャ",
      layers: [{ name: "クライアント" }, { name: "エッジ層" }, { name: "マイクロサービス" }, { name: "データ基盤" }],
      nodes: [
        { id: "web", label: "Web アプリ", description: "React ベースの管理画面", icon: "thesvg-color:react-light", layer: "クライアント" },
        { id: "mobile", label: "モバイル端末", description: "iOS・Android 向けアプリ", icon: "tabler:device-mobile", layer: "クライアント" },
        { id: "gw", label: "API ゲートウェイ", description: "認証・レート制御・配信", icon: "tabler:shield-lock", layer: "エッジ層" },
        { id: "auth", label: "認証基盤", description: "SSO 連携と権限管理", icon: "tabler:key", layer: "マイクロサービス" },
        { id: "core", label: "業務 API", description: "注文・決済の分散処理", icon: "tabler:server-cog", layer: "マイクロサービス" },
        { id: "worker", label: "非同期ワーカー", description: "通知配信・集計バッチ", icon: "tabler:bolt", layer: "マイクロサービス" },
        { id: "pg", label: "PostgreSQL", description: "高可用性プライマリ DB", icon: "thesvg-color:postgresql", layer: "データ基盤" },
        { id: "redis", label: "Redis クラスター", description: "高速キャッシュ・キュー", icon: "thesvg-color:redis", layer: "データ基盤" },
      ],
      edges: [
        { from: "web", to: "gw" },
        { from: "mobile", to: "gw" },
        { from: "gw", to: "auth" },
        { from: "gw", to: "core" },
        { from: "core", to: "pg" },
        { from: "core", to: "redis" },
        { from: "worker", to: "redis" },
        { from: "worker", to: "pg" },
      ],
    },
  },
  {
    designId: "flowchart-horizontal-icon-steps-side-branches",
    group: "architecture-flow",
    zhTitle: "横向决策流程图",
    jaTitle: "水平フローチャート（分岐付き）",
    zhDescription: "带条件分支、图标节点与清晰路径标注",
    jaDescription: "条件分岐とアイコン付きステップの業務フロー",
    zhParameters: {
      title: "账号安全重置流程",
      nodes: [
        { id: "start", label: "发起密码重置", kind: "start", icon: "tabler:lock-question" },
        { id: "email", label: "输入绑定邮箱", kind: "process", icon: "tabler:mail" },
        { id: "exists", label: "账号是否存在？", kind: "decision" },
        { id: "send", label: "发送限时验证链接", kind: "process", icon: "tabler:send" },
        { id: "mfa", label: "已开启双重验证？", kind: "decision" },
        { id: "otp", label: "校验动态口令", kind: "process", icon: "tabler:device-mobile" },
        { id: "reset", label: "设置新登录密码", kind: "process", icon: "tabler:key" },
        { id: "done", label: "重置完成并登录", kind: "end", icon: "tabler:circle-check" },
        { id: "notice", label: "展示统一安全提示", kind: "process", icon: "tabler:message-circle" },
        { id: "close", label: "结束本次请求", kind: "end", icon: "tabler:circle-x" },
      ],
      edges: [
        { from: "start", to: "email" },
        { from: "email", to: "exists" },
        { from: "exists", to: "send", label: "是" },
        { from: "exists", to: "notice", label: "否" },
        { from: "notice", to: "close" },
        { from: "send", to: "mfa" },
        { from: "mfa", to: "reset", label: "否" },
        { from: "mfa", to: "otp", label: "是" },
        { from: "otp", to: "reset" },
        { from: "reset", to: "done" },
      ],
    },
    jaParameters: {
      title: "パスワード再設定フロー",
      nodes: [
        { id: "start", label: "再設定を申請", kind: "start", icon: "tabler:lock-question" },
        { id: "email", label: "登録メールを入力", kind: "process", icon: "tabler:mail" },
        { id: "exists", label: "登録済みか？", kind: "decision" },
        { id: "send", label: "認証リンクを送信", kind: "process", icon: "tabler:send" },
        { id: "mfa", label: "二要素認証あり？", kind: "decision" },
        { id: "otp", label: "ワンタイム確認", kind: "process", icon: "tabler:device-mobile" },
        { id: "reset", label: "新パスワード登録", kind: "process", icon: "tabler:key" },
        { id: "done", label: "ログイン完了", kind: "end", icon: "tabler:circle-check" },
        { id: "notice", label: "共通案内を表示", kind: "process", icon: "tabler:message-circle" },
        { id: "close", label: "リクエスト終了", kind: "end", icon: "tabler:circle-x" },
      ],
      edges: [
        { from: "start", to: "email" },
        { from: "email", to: "exists" },
        { from: "exists", to: "send", label: "はい" },
        { from: "exists", to: "notice", label: "いいえ" },
        { from: "notice", to: "close" },
        { from: "send", to: "mfa" },
        { from: "mfa", to: "reset", label: "いいえ" },
        { from: "mfa", to: "otp", label: "はい" },
        { from: "otp", to: "reset" },
        { from: "reset", to: "done" },
      ],
    },
  },
  {
    designId: "timeline-zigzag-icon-cards",
    group: "timeline-roadmap",
    zhTitle: "交错里程碑时间轴",
    jaTitle: "ジグザグ型タイムライン",
    zhDescription: "上下交替展示关键阶段、日期与说明卡片",
    jaDescription: "日付・アイコン・説明を交互に配置した進捗年表",
    zhParameters: {
      title: "新产品从立项到全球发布",
      subtext: "2026 上半年核心研发与上线里程碑",
      milestones: [
        { title: "用户深度调研", description: "访谈 20 位一线团队负责人，梳理核心痛点与离线场景。", icon: "tabler:search", date: "2026年1月" },
        { title: "交互原型验证", description: "完成「中日双语」核心流程原型并邀请 5 家客户实测。", icon: "tabler:pencil", date: "2026年2月" },
        { title: "受邀内测发布", description: "面向 300 位种子用户开放灰度体验并接入异常监控。", icon: "tabler:test-pipe", date: "2026年4月" },
        { title: "安全合规审计", description: "完成外部渗透测试、权限加固与数据隐私合规认证。", icon: "tabler:shield-check", date: "2026年5月" },
        { title: "正式全量上线", description: "同步登陆网页端与桌面端，发布完整更新日志与案例。", icon: "tabler:rocket", date: "2026年6月" },
        { title: "首月数据复盘", description: "汇总留存率、导出效率与工单反馈，规划下阶段迭代。", icon: "tabler:chart-line", date: "2026年7月" },
      ],
    },
    jaParameters: {
      title: "新規プロダクト立ち上げタイムライン",
      subtext: "調査から正式リリース・初回振り返りまでの主要マイルストーン",
      milestones: [
        { title: "ユーザー調査", description: "現場チーム 20 名へのヒアリングで業務課題を抽出。", icon: "tabler:search", date: "2026年1月" },
        { title: "プロトタイプ検証", description: "主要画面の試作版を顧客 5 社でテスト評価。", icon: "tabler:pencil", date: "2026年2月" },
        { title: "クローズドβ版", description: "招待ユーザー 300 名へ公開し、障害計測を開始。", icon: "tabler:test-pipe", date: "2026年4月" },
        { title: "セキュリティ監査", description: "外部診断と脆弱性修正を完了し公開基準を達成。", icon: "tabler:shield-check", date: "2026年5月" },
        { title: "一般公開リリース", description: "全ユーザー向けに提供開始し、導入ガイドを公開。", icon: "tabler:rocket", date: "2026年6月" },
        { title: "初月レトロスペクティブ", description: "定着率と問い合わせ傾向を分析し次期計画へ反映。", icon: "tabler:chart-line", date: "2026年7月" },
      ],
    },
  },
  {
    designId: "roadmap-swimlanes-period-columns-bars",
    group: "timeline-roadmap",
    zhTitle: "多泳道季度路线图",
    jaTitle: "スイムレーン型ロードマップ",
    zhDescription: "按团队泳道与季度列清晰规划跨周期项目条",
    jaDescription: "チーム別レーンと四半期列で施策を整理する計画表",
    zhParameters: {
      title: "2026 年度产品研发路线图",
      subtext: "按业务团队与季度划分重点交付项",
      periods: ["2026 Q1", "2026 Q2", "2026 Q3", "2026 Q4"],
      laneLabel: "负责团队",
      lanes: [
        { name: "客户端", icon: "tabler:device-mobile" },
        { name: "基础平台", icon: "tabler:server" },
        { name: "增长团队", icon: "tabler:chart-line" },
      ],
      initiatives: [
        { lane: "客户端", title: "离线编辑模式", start: "2026 Q1", end: "2026 Q2" },
        { lane: "客户端", title: "桌面小组件", start: "2026 Q3", end: "2026 Q3" },
        { lane: "客户端", title: "平板分屏适配", start: "2026 Q4", end: "2026 Q4" },
        { lane: "基础平台", title: "数据库架构升级", start: "2026 Q1", end: "2026 Q1" },
        { lane: "基础平台", title: "开放 API v2", start: "2026 Q2", end: "2026 Q4" },
        { lane: "基础平台", title: "企业级 SSO 认证", start: "2026 Q2", end: "2026 Q3" },
        { lane: "增长团队", title: "新用户引导体系", start: "2026 Q1", end: "2026 Q2" },
        { lane: "增长团队", title: "邀请裂变激励", start: "2026 Q3", end: "2026 Q4" },
      ],
    },
    jaParameters: {
      title: "2026年度 プロダクトロードマップ",
      subtext: "チーム別・四半期ごとの主要開発テーマ",
      periods: ["2026 Q1", "2026 Q2", "2026 Q3", "2026 Q4"],
      laneLabel: "担当チーム",
      lanes: [
        { name: "モバイル", icon: "tabler:device-mobile" },
        { name: "基盤開発", icon: "tabler:server" },
        { name: "グロース", icon: "tabler:chart-line" },
      ],
      initiatives: [
        { lane: "モバイル", title: "オフライン同期対応", start: "2026 Q1", end: "2026 Q2" },
        { lane: "モバイル", title: "iOS ウィジェット", start: "2026 Q3", end: "2026 Q3" },
        { lane: "モバイル", title: "タブレット最適化", start: "2026 Q4", end: "2026 Q4" },
        { lane: "基盤開発", title: "DB バージョン刷新", start: "2026 Q1", end: "2026 Q1" },
        { lane: "基盤開発", title: "公開 API v2 展開", start: "2026 Q2", end: "2026 Q4" },
        { lane: "基盤開発", title: "法人向け SSO 連携", start: "2026 Q2", end: "2026 Q3" },
        { lane: "グロース", title: "初回オンボーディング", start: "2026 Q1", end: "2026 Q2" },
        { lane: "グロース", title: "紹介キャンペーン基盤", start: "2026 Q3", end: "2026 Q4" },
      ],
    },
  },
  {
    designId: "swot-quadrant-letter-badges-bullets",
    group: "comparison-swot",
    zhTitle: "SWOT 四象限战略矩阵",
    jaTitle: "SWOT 4象限分析マトリクス",
    zhDescription: "经典四象限布局，直观呈现优势、劣势、机会与威胁",
    jaDescription: "強み・弱み・機会・脅威を構造化する定番フレームワーク",
    zhParameters: {
      title: "SaaS 协作工具出海战略 SWOT 分析",
      strengths: {
        points: [
          "原生支持中日英三语字形与确定性矢量排版",
          "六个月付费客户留存率稳定保持在 74% 以上",
          "本地轻量导出，完美兼容 Figma 与幻灯片工具",
        ],
      },
      weaknesses: {
        points: [
          "海外品牌知名度仍处于早期积累阶段",
          "复杂企业级权限与私有化部署方案尚待完善",
          "多端实时协同编辑能力尚未全面开放",
        ],
      },
      opportunities: {
        points: [
          "中日技术文档与双语提案的自动化出图需求激增",
          "AI 编程助手生态兴起，MCP 与插件集成空间广阔",
          "跨国团队对统一视觉规范的矢量图表付费意愿强",
        ],
      },
      threats: {
        points: [
          "综合白板与演示软件加速内建 AI 绘图能力",
          "开源竞品快速跟进拉低基础功能差异化门槛",
          "各地区企业数据合规与隐私审查日趋严格",
        ],
      },
    },
    jaParameters: {
      title: "新規 SaaS 事業展開に向けた SWOT 分析",
      strengths: {
        points: [
          "日本語・中国語に完全対応した高精度 SVG 描画エンジン",
          "継続率 74% を誇る高いリピート利用と操作性",
          "Figma・PowerPoint で崩れないアウトライン出力に対応",
        ],
      },
      weaknesses: {
        points: [
          "エンタープライズ領域での導入実績がまだ少ない",
          "オンプレミス環境向けの運用体制が発展途上",
          "複数人でのリアルタイム共同編集機能が未搭載",
        ],
      },
      opportunities: {
        points: [
          "生成 AI と連携した技術資料・提案書の自動図解需要が拡大",
          "日中バイリンガル案件における資料統一ニーズの増加",
          "デザインシステムに準拠した図表テンプレート市場の成長",
        ],
      },
      threats: {
        points: [
          "大手ホワイトボード・スライド製品による AI 図解の標準化",
          "無料ツール増加に伴う個人プランの価格競争激化",
          "法人導入時のセキュリティ・データ保護要件の厳格化",
        ],
      },
    },
  },
  {
    designId: "versus-top-icon-tinted-checklist",
    group: "comparison-swot",
    zhTitle: "双方案对比清单",
    jaTitle: "2案比較チェックリスト",
    zhDescription: "左右分栏高亮对比两种方案的特性标签与核心要点",
    jaDescription: "2つの選択肢の特徴とメリットを左右で比較する構成",
    zhParameters: {
      title: "导出格式对比：内嵌字体 SVG vs 文字转路径 SVG",
      sides: [
        {
          name: "内嵌 WOFF2 字形子集",
          icon: "tabler:typography",
          traits: ["可检索文字", "体积小巧"],
          points: [
            "保留原始文本节点，网页中可直接选中复制文字或被搜索引擎索引。",
            "仅提取当前图表出现的汉字与假名，通常仅增加数十 KB 体积。",
            "适合直接嵌入文档站点、博客、Notion 与现代浏览器展示。",
          ],
        },
        {
          name: "文字转路径（Outline）",
          icon: "tabler:vector-bezier-2",
          traits: ["100% 零乱码", "跨软件一致"],
          points: [
            "将所有文字转为精确矢量路径，彻底摆脱系统字体与软件渲染差异。",
            "导入 Figma、PowerPoint、Keynote 或印刷排版工具绝不发生字体回退。",
            "适合最终定稿交付、对外汇报 PPT 及品牌规范归档场景。",
          ],
        },
      ],
    },
    jaParameters: {
      title: "SVG 出力方式の比較：WOFF2 埋込 vs アウトライン化",
      sides: [
        {
          name: "WOFF2 サブセット埋込",
          icon: "tabler:typography",
          traits: ["テキスト選択可", "軽量サイズ"],
          points: [
            "文字情報を保持するため、Web 上での検索やコピー・アクセシビリティに優れる。",
            "図表内で使用された漢字・かなのみを抽出するためファイル容量を抑えられる。",
            "技術ドキュメントや Web サイトへの直接埋め込み用途に最適。",
          ],
        },
        {
          name: "文字アウトライン（パス変換）",
          icon: "tabler:vector-bezier-2",
          traits: ["文字化けゼロ", "完全再現"],
          points: [
            "すべての文字をベクターパスへ変換し、環境ごとのフォント差異を完全に解消。",
            "Figma・PowerPoint・Keynote へ読み込んでも字間や太さが一切崩れない。",
            "最終提案資料の納品や印刷・デザイン編集時の安全策として最適。",
          ],
        },
      ],
    },
  },
  {
    designId: "funnel-stacked-right-callouts",
    group: "funnel-cycle-tree",
    zhTitle: "转化漏斗与右侧指标",
    jaTitle: "段階別コンバージョンファネル",
    zhDescription: "层叠漏斗结构配右侧数据指标与转化说明",
    jaDescription: "各ステップの数値と詳細を右側コールアウトで示すファネル",
    zhParameters: {
      title: "SaaS 自助增长转化漏斗",
      subtext: "上季度全渠道获客至付费转化统计",
      stages: [
        { title: "官网独立访客", description: "来自自然搜索、技术专栏与口碑推荐的访问用户。", icon: "tabler:eye", value: "48,200" },
        { title: "注册试用账号", description: "完成工作空间初始化并首次创建矢量图表。", icon: "tabler:user-plus", value: "3,860" },
        { title: "活跃协作团队", description: "邀请协作者加入并完成 3 次以上导出分享。", icon: "tabler:users", value: "1,240" },
        { title: "正式付费客户", description: "试用期结束前升级至专业版或团队订阅方案。", icon: "tabler:credit-card", value: "412" },
      ],
    },
    jaParameters: {
      title: "セルフサーブ型 SaaS 転換ファネル",
      subtext: "前四半期・全チャネル合計の獲得から有料化までの推移",
      stages: [
        { title: "サイト訪問者", description: "自然検索・技術記事・紹介リンク経由のユニーク訪問。", icon: "tabler:eye", value: "48,200" },
        { title: "無料トライアル登録", description: "ワークスペースを作成し初回図表の生成を完了。", icon: "tabler:user-plus", value: "3,860" },
        { title: "定着アクティブチーム", description: "メンバーを招待し 3 回以上の書き出しを実行。", icon: "tabler:users", value: "1,240" },
        { title: "有料プラン契約", description: "試用期間内にプロまたはチームプランへ移行。", icon: "tabler:credit-card", value: "412" },
      ],
    },
  },
  {
    designId: "cycle-ring-icon-nodes-outer-labels",
    group: "funnel-cycle-tree",
    zhTitle: "环形迭代闭环图",
    jaTitle: "リング型サイクルプロセス図",
    zhDescription: "环形节点图标与外围说明，呈现持续迭代闭环",
    jaDescription: "中心テーマと外周ステップで継続改善を示す循環図",
    zhParameters: {
      title: "敏捷产品持续迭代闭环",
      subtext: "从洞察需求到数据度量驱动下一轮优化",
      center: "构建 · 度量 · 认知",
      stages: [
        { title: "需求探索", description: "深入客户工作流，定位高价值核心问题。", icon: "tabler:search" },
        { title: "目标定义", description: "收敛需求范围，明确可量化的验收指标。", icon: "tabler:target" },
        { title: "方案设计", description: "快速产出交互原型并组织小范围可用性测试。", icon: "tabler:pencil" },
        { title: "工程交付", description: "以灰度开关分阶段构建并自动化回归验证。", icon: "tabler:code" },
        { title: "上线推广", description: "同步发布更新说明、模板案例与使用指南。", icon: "tabler:rocket" },
        { title: "效果复盘", description: "追踪留存与反馈数据，开启下一轮增长周期。", icon: "tabler:chart-line" },
      ],
    },
    jaParameters: {
      title: "プロダクト継続改善サイクル",
      subtext: "課題発見から検証・計測までを高速に回す開発ループ",
      center: "構築・計測・学習",
      stages: [
        { title: "課題発見", description: "ユーザーインタビューを通じて本質的な課題を特定。", icon: "tabler:search" },
        { title: "要件定義", description: "解決すべき優先テーマと成功指標を明確化。", icon: "tabler:target" },
        { title: "設計・試作", description: "プロトタイプを作成し少人数テストで素早く検証。", icon: "tabler:pencil" },
        { title: "開発・実装", description: "フィーチャーフラグを活用し段階的に安全実装。", icon: "tabler:code" },
        { title: "リリース展開", description: "リリースノートとガイドを添えて全顧客へ提供。", icon: "tabler:rocket" },
        { title: "効果測定", description: "利用率とフィードバックを分析し次期改善へ繋ぐ。", icon: "tabler:chart-line" },
      ],
    },
  },
  {
    designId: "tree-left-right-curved-links-leaf-pills",
    group: "funnel-cycle-tree",
    zhTitle: "横向树状分类图",
    jaTitle: "横展開ツリー階層図",
    zhDescription: "优雅贝塞尔曲线连接多级知识体系或产品架构",
    jaDescription: "曲線リンクでカテゴリと詳細要素を整理する階層ツリー",
    zhParameters: {
      title: "现代云计算服务分层体系",
      subtext: "按托管深度划分核心云服务与常见能力模块",
      nodes: [
        { id: "root", label: "云计算服务" },
        { id: "iaas", parent: "root", label: "基础设施 IaaS" },
        { id: "vm", parent: "iaas", label: "弹性计算集群" },
        { id: "block", parent: "iaas", label: "分布式块存储" },
        { id: "vpc", parent: "iaas", label: "专有虚拟网络" },
        { id: "paas", parent: "root", label: "平台能力 PaaS" },
        { id: "app", parent: "paas", label: "容器托管平台" },
        { id: "db", parent: "paas", label: "托管云数据库" },
        { id: "queue", parent: "paas", label: "消息队列中间件" },
        { id: "serverless", parent: "root", label: "无服务器架构" },
        { id: "fn", parent: "serverless", label: "云函数计算" },
        { id: "edge", parent: "serverless", label: "边缘节点脚本" },
        { id: "saas", parent: "root", label: "软件应用 SaaS" },
        { id: "docs", parent: "saas", label: "在线协作文档" },
        { id: "crm", parent: "saas", label: "客户关系管理" },
        { id: "bi", parent: "saas", label: "智能数据分析" },
      ],
    },
    jaParameters: {
      title: "クラウドサービス分類ツリー",
      subtext: "マネージド範囲ごとに整理した主要クラウド構成要素",
      nodes: [
        { id: "root", label: "クラウド基盤" },
        { id: "iaas", parent: "root", label: "インフラ IaaS" },
        { id: "vm", parent: "iaas", label: "仮想マシン群" },
        { id: "block", parent: "iaas", label: "ブロックストレージ" },
        { id: "vpc", parent: "iaas", label: "仮想ネットワーク" },
        { id: "paas", parent: "root", label: "開発基盤 PaaS" },
        { id: "app", parent: "paas", label: "アプリ実行環境" },
        { id: "db", parent: "paas", label: "マネージド DB" },
        { id: "queue", parent: "paas", label: "メッセージキュー" },
        { id: "serverless", parent: "root", label: "サーバーレス" },
        { id: "fn", parent: "serverless", label: "関数実行基盤" },
        { id: "edge", parent: "serverless", label: "エッジワーカー" },
        { id: "saas", parent: "root", label: "業務アプリ SaaS" },
        { id: "docs", parent: "saas", label: "ドキュメント共有" },
        { id: "crm", parent: "saas", label: "顧客管理 CRM" },
        { id: "bi", parent: "saas", label: "データ分析基盤" },
      ],
    },
  },
];

export function getCuratedPreset(designId: string): CuratedPreset | undefined {
  return CURATED_PRESETS.find((p) => p.designId === designId);
}
