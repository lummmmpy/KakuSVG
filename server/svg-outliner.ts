import { Resvg } from "@resvg/resvg-js";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SVGDIAGRAM_FONTS_DIR = resolve(__dirname, "..", "node_modules", "svgdiagram-ai", "dist", "fonts");

interface InheritedTextStyle {
  fontSize: number;
  fontWeight: number;
  textAnchor: "start" | "middle" | "end";
  dominantBaseline: string;
  letterSpacing: number;
  fill: string;
  fillOpacity?: string;
  opacity?: string;
  stroke?: string;
  strokeWidth?: string;
}

const DEFAULT_STYLE: InheritedTextStyle = {
  fontSize: 14,
  fontWeight: 400,
  textAnchor: "start",
  dominantBaseline: "alphabetic",
  letterSpacing: 0,
  fill: "#0f172a",
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
};

function decodeXmlEntities(str: string): string {
  return str.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (entity, hex, dec, name) => {
    if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
    const cp = hex ? Number.parseInt(hex, 16) : Number.parseInt(dec, 10);
    return Number.isFinite(cp) ? String.fromCodePoint(cp) : entity;
  });
}

function parseAttributes(attrStr: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(attrStr)) !== null) {
    attrs[m[1]] = decodeXmlEntities(m[2] ?? m[3] ?? "");
  }
  return attrs;
}

function parseInlineStyle(styleStr: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!styleStr) return out;
  for (const part of styleStr.split(";")) {
    const idx = part.indexOf(":");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const val = part.slice(idx + 1).trim();
    if (key && val) out[key] = val;
  }
  return out;
}

function parseNum(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const n = Number.parseFloat(val);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeWeight(val: string | undefined, fallback: number): number {
  if (!val) return fallback;
  const lower = val.trim().toLowerCase();
  if (lower === "normal") return 400;
  if (lower === "medium") return 500;
  if (lower === "semibold") return 600;
  if (lower === "bold") return 700;
  const n = Number.parseInt(lower, 10);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.max(200, Math.min(900, Math.round(n / 100) * 100));
  return clamped;
}

function mergeStyle(parent: InheritedTextStyle, attrs: Record<string, string>): InheritedTextStyle {
  const inline = parseInlineStyle(attrs.style);
  const get = (k: string) => inline[k] ?? attrs[k];
  const anchorRaw = get("text-anchor");
  const textAnchor: InheritedTextStyle["textAnchor"] =
    anchorRaw === "middle" || anchorRaw === "end" || anchorRaw === "start" ? anchorRaw : parent.textAnchor;

  return {
    fontSize: parseNum(get("font-size"), parent.fontSize),
    fontWeight: normalizeWeight(get("font-weight"), parent.fontWeight),
    textAnchor,
    dominantBaseline: get("dominant-baseline") ?? parent.dominantBaseline,
    letterSpacing: parseNum(get("letter-spacing"), parent.letterSpacing),
    fill: get("fill") ?? parent.fill,
    fillOpacity: get("fill-opacity") ?? parent.fillOpacity,
    opacity: get("opacity") ?? parent.opacity,
    stroke: get("stroke") ?? parent.stroke,
    strokeWidth: get("stroke-width") ?? parent.strokeWidth,
  };
}

function escapeAttr(val: string): string {
  return val.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function fmt(n: number): string {
  return Number(n.toFixed(2)).toString();
}

function glyphPathToSvgD(glyph: any, scale: number, ox: number, oy: number): string {
  const commands = glyph?.path?.commands;
  if (!Array.isArray(commands) || commands.length === 0) return "";
  const parts: string[] = [];
  for (const { command, args } of commands) {
    if (command === "moveTo") {
      parts.push(`M${fmt(ox + args[0] * scale)} ${fmt(oy - args[1] * scale)}`);
    } else if (command === "lineTo") {
      parts.push(`L${fmt(ox + args[0] * scale)} ${fmt(oy - args[1] * scale)}`);
    } else if (command === "quadraticCurveTo") {
      parts.push(
        `Q${fmt(ox + args[0] * scale)} ${fmt(oy - args[1] * scale)} ${fmt(ox + args[2] * scale)} ${fmt(oy - args[3] * scale)}`,
      );
    } else if (command === "bezierCurveTo") {
      parts.push(
        `C${fmt(ox + args[0] * scale)} ${fmt(oy - args[1] * scale)} ${fmt(ox + args[2] * scale)} ${fmt(oy - args[3] * scale)} ${fmt(ox + args[4] * scale)} ${fmt(oy - args[5] * scale)}`,
      );
    } else if (command === "closePath") {
      parts.push("Z");
    }
  }
  return parts.join("");
}

/**
 * Converts all <text> elements in an SVG produced by svgdiagram-ai into pure vector <path> outlines
 * using the exact fontkit layout engine (including Noto Sans SC / JP variable weight instances),
 * and removes embedded @font-face WOFF2 rules so the output SVG has zero font dependencies.
 */
export async function outlineSvgText(
  svg: string,
  fontId = "noto-sans-sc",
): Promise<{ svg: string; pathCount: number }> {
  const layoutFontsMod = await import(new URL(`file://${SVGDIAGRAM_FONTS_DIR}/layout-fonts.js`).href);
  const familiesMod = await import(new URL(`file://${SVGDIAGRAM_FONTS_DIR}/font-families.js`).href);
  const cjkMod = await import(new URL(`file://${SVGDIAGRAM_FONTS_DIR}/cjk-support.js`).href);

  const { cssName } = familiesMod.resolveFont(fontId);
  const fontsByWeight: Map<number, any[]> = await layoutFontsMod.loadLayoutFonts(fontId);
  const trackedFeatures = Object.fromEntries(
    layoutFontsMod.TRACKED_TEXT_OFF_FEATURES.map((tag: string) => [tag, false]),
  );

  // Tokenize SVG into tags and text segments to track ancestor attribute inheritance accurately.
  const tokenRegex = /<!--[\s\S]*?-->|<\/?[a-zA-Z_:][\w:.-]*(?:\s+(?:[^"'<>]|"[^"]*"|'[^']*')*)?\s*\/?>|[^<]+/g;
  const tokens = svg.match(tokenRegex) ?? [];

  const styleStack: InheritedTextStyle[] = [DEFAULT_STYLE];
  const output: string[] = [];
  let pathCount = 0;

  async function renderTextRunToPaths(
    rawText: string,
    x: number,
    y: number,
    style: InheritedTextStyle,
    extraTransform?: string,
    extraClass?: string,
  ): Promise<string> {
    const text = decodeXmlEntities(rawText);
    if (!text.trim()) return "";

    const weightFaces = fontsByWeight.get(style.fontWeight) ?? fontsByWeight.get(400)!;
    const features = style.letterSpacing === 0 ? undefined : trackedFeatures;
    const runs = layoutFontsMod.fontRuns(text, weightFaces, cssName);

    // Prepare shaped runs (for CJK variable slices, obtain true weight-instanced font via subsetFont -> truetype -> getVariation)
    const shapedRuns: Array<{ font: any; layout: any }> = [];
    let totalWidth = 0;
    let maxAscent = 0;
    let maxDescent = 0;

    for (const run of runs) {
      let font = run.face.font;
      if (run.face.isCjk && run.face.slice) {
        font = await cjkMod.getCjkOutlineFont(run.face.slice, run.text, style.fontWeight);
      }
      const scale = style.fontSize / font.unitsPerEm;
      const layout = font.layout(run.text, features);
      shapedRuns.push({ font, layout });
      totalWidth += layout.advanceWidth * scale;
      if (font.ascent) maxAscent = Math.max(maxAscent, font.ascent * scale);
      if (font.descent) maxDescent = Math.min(maxDescent, font.descent * scale);
    }

    const graphemeCount = [...text].length;
    if (style.letterSpacing !== 0 && graphemeCount > 0) {
      totalWidth += graphemeCount * style.letterSpacing;
    }

    let startX = x;
    if (style.textAnchor === "middle") startX = x - totalWidth / 2;
    else if (style.textAnchor === "end") startX = x - totalWidth;

    let baselineY = y;
    if (style.dominantBaseline === "central" || style.dominantBaseline === "middle") {
      baselineY = y + (maxAscent + maxDescent) / 2;
    } else if (style.dominantBaseline === "hanging" || style.dominantBaseline === "text-before-edge") {
      baselineY = y + maxAscent;
    }

    let penX = startX;
    const dParts: string[] = [];

    for (const { font, layout } of shapedRuns) {
      const scale = style.fontSize / font.unitsPerEm;
      for (let i = 0; i < layout.glyphs.length; i++) {
        const glyph = layout.glyphs[i];
        const pos = layout.positions[i];
        const gx = penX + (pos.xOffset || 0) * scale;
        const gy = baselineY - (pos.yOffset || 0) * scale;
        const d = glyphPathToSvgD(glyph, scale, gx, gy);
        if (d) dParts.push(d);
        penX += pos.xAdvance * scale + style.letterSpacing;
      }
    }

    if (dParts.length === 0) return "";
    pathCount += 1;

    const attrs: string[] = [`d="${dParts.join(" ")}"`, `fill="${escapeAttr(style.fill)}"`];
    if (style.fillOpacity) attrs.push(`fill-opacity="${escapeAttr(style.fillOpacity)}"`);
    if (style.opacity) attrs.push(`opacity="${escapeAttr(style.opacity)}"`);
    if (style.stroke && style.stroke !== "none") attrs.push(`stroke="${escapeAttr(style.stroke)}"`);
    if (style.strokeWidth) attrs.push(`stroke-width="${escapeAttr(style.strokeWidth)}"`);
    if (extraTransform) attrs.push(`transform="${escapeAttr(extraTransform)}"`);
    if (extraClass) attrs.push(`class="${escapeAttr(extraClass)}"`);

    return `<path ${attrs.join(" ")}/>`;
  }

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];

    // Strip @font-face WOFF2 blocks inside <style> since all text is now pure vector paths
    if (/^<style\b/i.test(token)) {
      let styleBlock = token;
      i += 1;
      while (i < tokens.length && !/^<\/style>/i.test(tokens[i])) {
        styleBlock += tokens[i];
        i += 1;
      }
      if (i < tokens.length) {
        styleBlock += tokens[i];
        i += 1;
      }
      const cleaned = styleBlock
        .replace(/@font-face\{[^}]*\}/g, "")
        .replace(/svg\{font-family:[^}]*\}/g, "");
      output.push(cleaned);
      continue;
    }

    // Intercept <text ...>...</text>
    if (/^<text\b/i.test(token)) {
      const isSelfClosing = /\/>$/.test(token);
      const openAttrsStr = token.replace(/^<text\b/i, "").replace(/\/?>$/, "");
      const textAttrs = parseAttributes(openAttrsStr);
      const textStyle = mergeStyle(styleStack[styleStack.length - 1], textAttrs);
      const baseX = parseNum(textAttrs.x, 0) + parseNum(textAttrs.dx, 0);
      const baseY = parseNum(textAttrs.y, 0) + parseNum(textAttrs.dy, 0);
      const textTransform = textAttrs.transform;
      const textClass = textAttrs.class;

      if (isSelfClosing) {
        i += 1;
        continue;
      }

      // Collect inner tokens up to </text>
      const innerTokens: string[] = [];
      i += 1;
      let depth = 1;
      while (i < tokens.length && depth > 0) {
        if (/^<text\b/i.test(tokens[i]) && !/\/>$/.test(tokens[i])) depth += 1;
        else if (/^<\/text>/i.test(tokens[i])) {
          depth -= 1;
          if (depth === 0) {
            i += 1;
            break;
          }
        }
        innerTokens.push(tokens[i]);
        i += 1;
      }

      // Check whether this <text> contains <tspan> children or plain text
      const hasTspan = innerTokens.some((t) => /^<tspan\b/i.test(t));
      if (!hasTspan) {
        const plain = innerTokens.filter((t) => !t.startsWith("<")).join("");
        const outlined = await renderTextRunToPaths(plain, baseX, baseY, textStyle, textTransform, textClass);
        if (outlined) output.push(outlined);
      } else {
        const groupParts: string[] = [];
        let curX = baseX;
        let curY = baseY;
        let curSpanStyle = textStyle;
        for (const inner of innerTokens) {
          if (/^<tspan\b/i.test(inner)) {
            const spanAttrs = parseAttributes(inner.replace(/^<tspan\b/i, "").replace(/\/?>$/, ""));
            curSpanStyle = mergeStyle(textStyle, spanAttrs);
            if (spanAttrs.x !== undefined) curX = parseNum(spanAttrs.x, curX);
            if (spanAttrs.y !== undefined) curY = parseNum(spanAttrs.y, curY);
            if (spanAttrs.dx !== undefined) curX += parseNum(spanAttrs.dx, 0);
            if (spanAttrs.dy !== undefined) curY += parseNum(spanAttrs.dy, 0);
          } else if (/^<\/tspan>/i.test(inner)) {
            curSpanStyle = textStyle;
          } else if (!inner.startsWith("<")) {
            const p = await renderTextRunToPaths(inner, curX, curY, curSpanStyle);
            if (p) groupParts.push(p);
          }
        }
        if (groupParts.length > 0) {
          const gAttrs: string[] = [];
          if (textTransform) gAttrs.push(`transform="${escapeAttr(textTransform)}"`);
          if (textClass) gAttrs.push(`class="${escapeAttr(textClass)}"`);
          output.push(gAttrs.length ? `<g ${gAttrs.join(" ")}>${groupParts.join("")}</g>` : groupParts.join(""));
        }
      }
      continue;
    }

    // Track opening/closing tags for style inheritance (<svg>, <g>, etc.)
    if (/^<[a-zA-Z]/.test(token) && !/\/>$/.test(token)) {
      const tagMatch = token.match(/^<([a-zA-Z_:][\w:.-]*)/);
      const tagName = tagMatch?.[1]?.toLowerCase() ?? "";
      const attrStr = token.slice((tagMatch?.[0]?.length ?? 1), -1);
      const attrs = parseAttributes(attrStr);
      if (tagName === "svg" || tagName === "g" || tagName === "a") {
        styleStack.push(mergeStyle(styleStack[styleStack.length - 1], attrs));
      } else {
        styleStack.push(styleStack[styleStack.length - 1]);
      }
      output.push(token);
      i += 1;
      continue;
    }

    if (/^<\/[a-zA-Z]/.test(token)) {
      if (styleStack.length > 1) styleStack.pop();
      output.push(token);
      i += 1;
      continue;
    }

    output.push(token);
    i += 1;
  }

  return { svg: output.join(""), pathCount };
}

/**
 * Server-side deterministic PNG rasterizer using Outlined SVG + @resvg/resvg-js.
 * Eliminates Safari / browser Canvas @font-face WOFF2 inconsistencies completely.
 */
export async function rasterizeSvgToPng(
  svg: string,
  options: { fontId?: string; scale?: number } = {},
): Promise<{ png: Buffer; width: number; height: number }> {
  const scale = Math.max(1, Math.min(4, Number(options.scale) || 2));
  const { svg: outlinedSvg } = await outlineSvgText(svg, options.fontId || "noto-sans-sc");
  const resvg = new Resvg(outlinedSvg, {
    fitTo: {
      mode: "zoom",
      value: scale,
    },
    font: {
      loadSystemFonts: false,
    },
  });
  const rendered = resvg.render();
  const png = rendered.asPng();
  return {
    png: Buffer.from(png),
    width: rendered.width,
    height: rendered.height,
  };
}
