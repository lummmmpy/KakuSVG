# KakuSVG

中日文 SVG 矢量图表工作室 — 基于 svgdiagram-ai 的 1,073 套出版级矢量模板，支持中文与日文出图。

## 功能

- **中日文字形**：Noto Sans SC / JP 子集内嵌，简体中文与日文汉字、假名各用各的字形
- **禁则换行**：避头避尾（kinsoku）处理，长标签自动断行
- **模板库**：1,073 套模板可搜索浏览，带中日文关键词翻译与精选预设
- **文字转路径**：Outline 导出，SVG 不再依赖字体，Figma / PPT / Keynote 直接用
- **高清 PNG**：服务端 2x / 3x 导出
- **AI 生图**：Gemini 自然语言生成图表（需配置 API key）

## 本地运行

前置：Node.js。

1. 安装依赖（安装时会自动给 svgdiagram-ai 打上中日文字体与禁则换行补丁）
2. 把 `GEMINI_API_KEY` 写进 `.env.local`（只用模板出图可不配，AI 生图才需要）
3. 启动开发服务，浏览器打开终端里打印的本地地址

## 来源

由 AI Studio 生成初版，司辰派单、小二壮验收维护。

## 致谢与许可证

KakuSVG 基于 [svgdiagram](https://github.com/tonyzedginidze/svgdiagram)（作者 Tony Zedginidze）的引擎与 1,073 套模板构建，在其之上增加了中文/日文字形、禁则换行、工作室界面与导出功能。感谢原作者的开源工作。

本项目代码以 GNU AGPL-3.0 许可证发布（见 [LICENSE](LICENSE)），与上游一致。按上游许可证的 Section 7 输出授权，用本工具生成的图表（SVG / PNG 等）归使用者所有，可自由用于个人与商业用途，无需署名。
