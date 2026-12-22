import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { patchSvgDiagramCjk } from "./scripts/patch-svgdiagram-cjk.mjs";
import {
  CORE_CATEGORY_GROUPS,
  CURATED_PRESETS,
  getCuratedPreset,
  translateCjkSearchQuery,
} from "./server/cjk-presets.ts";
import { outlineSvgText, rasterizeSvgToPng } from "./server/svg-outliner.ts";
import { generateDiagramWithAi, getConfiguredModel } from "./server/ai-generator.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

async function startServer() {
  // Ensure CJK font & kinsoku wrapping patches are applied BEFORE importing svgdiagram-ai
  patchSvgDiagramCjk();
  const sdk = await import("svgdiagram-ai");

  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Health & runtime config
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      model: getConfiguredModel(),
      fonts: sdk.FONT_IDS,
      categoriesCount: sdk.DESIGN_CATEGORY_IDS.length,
    });
  });

  // Core priority groups + curated CN/JP starter presets
  app.get("/api/presets", (_req, res) => {
    res.json({
      groups: CORE_CATEGORY_GROUPS,
      presets: CURATED_PRESETS.map((p) => ({
        designId: p.designId,
        group: p.group,
        zhTitle: p.zhTitle,
        jaTitle: p.jaTitle,
        zhDescription: p.zhDescription,
        jaDescription: p.jaDescription,
      })),
    });
  });

  // Search & browse all 1,073 templates (with CJK keyword translation + priority group support)
  app.get("/api/designs", async (req, res) => {
    try {
      const rawQuery = String(req.query.query ?? "").trim();
      const group = String(req.query.group ?? "").trim();
      const category = String(req.query.category ?? "").trim();
      const offset = Number.parseInt(String(req.query.offset ?? "0"), 10) || 0;
      const limit = Math.min(80, Math.max(1, Number.parseInt(String(req.query.limit ?? "30"), 10) || 30));

      const translatedQuery = translateCjkSearchQuery(rawQuery);

      if (group && group !== "all" && !category) {
        const groupDef = CORE_CATEGORY_GROUPS.find((g) => g.id === group);
        if (groupDef) {
          const allMatches = new Map<string, any>();
          // Curated featured templates for this group first (when no search query)
          if (!translatedQuery) {
            for (const preset of CURATED_PRESETS.filter((p) => p.group === group)) {
              try {
                const info = await sdk.getDesign(preset.designId);
                allMatches.set(preset.designId, {
                  ...info.design,
                  zhTitle: preset.zhTitle,
                  jaTitle: preset.jaTitle,
                  zhDescription: preset.zhDescription,
                  jaDescription: preset.jaDescription,
                  hasCjkPreset: true,
                });
              } catch {
                // Skip if missing
              }
            }
          }
          // Fetch templates across every category belonging to this priority group
          const perCat = await Promise.all(
            groupDef.categories.map((cat) =>
              sdk.listDesigns({ category: cat, query: translatedQuery, limit: 60 }),
            ),
          );
          for (const bucket of perCat) {
            for (const item of bucket.designs) {
              if (!allMatches.has(item.id)) {
                const preset = getCuratedPreset(item.id);
                allMatches.set(item.id, {
                  ...item,
                  ...(preset && {
                    zhTitle: preset.zhTitle,
                    jaTitle: preset.jaTitle,
                    zhDescription: preset.zhDescription,
                    jaDescription: preset.jaDescription,
                    hasCjkPreset: true,
                  }),
                });
              }
            }
          }
          const list = [...allMatches.values()];
          return res.json({
            designs: list.slice(offset, offset + limit),
            total: list.length,
            translatedQuery,
          });
        }
      }

      const result = await sdk.listDesigns({
        query: translatedQuery,
        category: category || undefined,
        offset,
        limit,
      });

      const enriched = result.designs.map((d: any) => {
        const preset = getCuratedPreset(d.id);
        return {
          ...d,
          ...(preset && {
            zhTitle: preset.zhTitle,
            jaTitle: preset.jaTitle,
            zhDescription: preset.zhDescription,
            jaDescription: preset.jaDescription,
            hasCjkPreset: true,
          }),
        };
      });

      res.json({
        designs: enriched,
        total: result.total,
        translatedQuery,
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Failed to list designs." });
    }
  });

  // Get full template schema, guidance, and default / CN / JP examples
  app.get("/api/designs/:id", async (req, res) => {
    try {
      const id = req.params.id;
      const detail = await sdk.getDesign(id);
      const preset = getCuratedPreset(id);
      res.json({
        ...detail,
        curated: preset
          ? {
              zhTitle: preset.zhTitle,
              jaTitle: preset.jaTitle,
              zhDescription: preset.zhDescription,
              jaDescription: preset.jaDescription,
              zhParameters: preset.zhParameters,
              jaParameters: preset.jaParameters,
            }
          : null,
      });
    } catch (err: any) {
      const status = err?.code === "unknown_design" ? 404 : 500;
      res.status(status).json({ error: err?.message || "Failed to load design." });
    }
  });

  // Icon search for visual editor
  app.get("/api/icons", (req, res) => {
    const query = String(req.query.query ?? "").trim();
    const limit = Math.min(24, Math.max(1, Number.parseInt(String(req.query.limit ?? "12"), 10) || 12));
    if (!query) return res.json({ icons: [], sets: [] });
    res.json(sdk.searchIcons(query, { limit }));
  });

  // Deterministic CJK SVG render (WOFF2 font subset embedded)
  app.post("/api/render", async (req, res) => {
    try {
      const { design, parameters, font, style, appearance, background, palette, options } = req.body ?? {};
      if (!design || typeof design !== "string") {
        return res.status(400).json({ error: "Missing required field: design" });
      }
      const rendered = await sdk.renderDiagram({
        design,
        parameters: parameters ?? {},
        font: font || "noto-sans-sc",
        style: style || "clean",
        appearance: appearance || "light",
        background,
        palette,
        options,
      });
      const fontFaceCount = (rendered.svg.match(/@font-face/g) || []).length;
      res.json({
        ...rendered,
        fontFaceCount,
        byteSize: Buffer.byteLength(rendered.svg, "utf8"),
      });
    } catch (err: any) {
      const status =
        err?.code === "invalid_parameters" || err?.code === "unknown_design" || err?.name === "TextFitError"
          ? 400
          : 500;
      res.status(status).json({
        error: err?.message || "Failed to render diagram.",
        code: err?.code || err?.name || "render_error",
      });
    }
  });

  // Export SVG with Text-to-Path Outlining (zero font dependencies for Figma / PPT / Keynote)
  app.post("/api/export/outline", async (req, res) => {
    try {
      const { design, parameters, font, style, appearance, background, palette, options, svg: existingSvg } =
        req.body ?? {};
      const fontId = font || "noto-sans-sc";
      let sourceSvg = existingSvg;
      let width = 0;
      let height = 0;

      if (!sourceSvg) {
        const rendered = await sdk.renderDiagram({
          design,
          parameters: parameters ?? {},
          font: fontId,
          style: style || "clean",
          appearance: appearance || "light",
          background,
          palette,
          options,
        });
        sourceSvg = rendered.svg;
        width = rendered.width;
        height = rendered.height;
      }

      const outlined = await outlineSvgText(sourceSvg, fontId);
      res.json({
        svg: outlined.svg,
        width,
        height,
        pathCount: outlined.pathCount,
        byteSize: Buffer.byteLength(outlined.svg, "utf8"),
      });
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Failed to outline SVG text." });
    }
  });

  // Server-side High-DPI PNG export (2x / 3x) via Outlined SVG + @resvg/resvg-js
  app.post("/api/export/png", async (req, res) => {
    try {
      const { design, parameters, font, style, appearance, background, palette, options, scale = 2 } = req.body ?? {};
      const fontId = font || "noto-sans-sc";
      const rendered = await sdk.renderDiagram({
        design,
        parameters: parameters ?? {},
        font: fontId,
        style: style || "clean",
        appearance: appearance || "light",
        background,
        palette,
        options,
      });

      const { png, width, height } = await rasterizeSvgToPng(rendered.svg, {
        fontId,
        scale: Number(scale) || 2,
      });

      res.setHeader("Content-Type", "image/png");
      res.setHeader("X-Image-Width", String(width));
      res.setHeader("X-Image-Height", String(height));
      res.setHeader("Content-Disposition", `attachment; filename="${design}-${scale}x.png"`);
      res.send(png);
    } catch (err: any) {
      res.status(500).json({ error: err?.message || "Failed to export PNG." });
    }
  });

  // Gemini AI natural-language CN/JP diagram generator
  app.post("/api/ai/generate", async (req, res) => {
    try {
      const result = await generateDiagramWithAi(req.body ?? {}, sdk);
      res.json(result);
    } catch (err: any) {
      const msg = err?.message || "AI generation failed.";
      const status = msg.includes("GEMINI_API_KEY") ? 503 : 400;
      res.status(status).json({ error: msg });
    }
  });

  const http = await import("node:http");
  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const disableHmr = process.env.DISABLE_HMR === "true";
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: !disableHmr,
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.resolve(distDir, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[KakuSVG] Server running at http://localhost:${PORT} (AI model: ${getConfiguredModel()})`);
  });
}

startServer().catch((err) => {
  console.error("[KakuSVG] Fatal startup error:", err);
  process.exit(1);
});
