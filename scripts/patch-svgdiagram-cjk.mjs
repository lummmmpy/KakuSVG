/**
 * Idempotent CJK (Simplified/Traditional Chinese & Japanese) patch for svgdiagram-ai.
 * Adds Noto Sans SC & Noto Sans JP variable font slice loading, real fontkit CJK metrics,
 * dynamic WOFF2 subset embedding, full CJK line-start + line-end kinsoku wrapping,
 * and exposes helpers for SVG text-to-path outlining.
 */
import { existsSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SVGDIAGRAM_DIST = resolve(__dirname, "..", "node_modules", "svgdiagram-ai", "dist");

const CJK_SUPPORT_JS = `import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { create as createFont } from "fontkit";
import subsetFont from "subset-font";

const CJK_PACKAGES = Object.freeze({
  sc: {
    id: "noto-sans-sc",
    pkg: "@fontsource-variable/noto-sans-sc",
    cssName: "Noto Sans SC",
  },
  jp: {
    id: "noto-sans-jp",
    pkg: "@fontsource-variable/noto-sans-jp",
    cssName: "Noto Sans JP",
  },
});

const sliceIndexCache = new Map();
const sliceDataCache = new Map();
const subsetCache = new Map();
const SUBSET_CACHE_LIMIT = 256;

function parseUnicodeRanges(rangeStr) {
  return rangeStr
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const cleaned = part.replace(/^U\\+/i, "");
      const [startHex, endHex = startHex] = cleaned.split("-");
      return [Number.parseInt(startHex, 16), Number.parseInt(endHex, 16)];
    });
}

function getSliceIndex(lang) {
  if (sliceIndexCache.has(lang)) return sliceIndexCache.get(lang);
  const { pkg } = CJK_PACKAGES[lang];
  const cssPath = fileURLToPath(import.meta.resolve(\`\${pkg}/index.css\`));
  const css = readFileSync(cssPath, "utf8");
  const slices = [];
  const regex = /src:\\s*url\\(\\.\\/(files\\/[^)]+\\.woff2)\\)[^}]*?unicode-range:\\s*([^;]+);/gs;
  let match;
  while ((match = regex.exec(css)) !== null) {
    const file = match[1];
    const unicodeRange = match[2].trim();
    slices.push({
      key: \`\${lang}:\${file}\`,
      lang,
      pkg,
      file,
      unicodeRange,
      ranges: parseUnicodeRanges(unicodeRange),
    });
  }
  sliceIndexCache.set(lang, slices);
  return slices;
}

function loadSliceData(slice) {
  if (sliceDataCache.has(slice.key)) return sliceDataCache.get(slice.key);
  const absPath = fileURLToPath(import.meta.resolve(\`\${slice.pkg}/\${slice.file}\`));
  const bytes = readFileSync(absPath);
  const font = createFont(bytes);
  const entry = { ...slice, bytes, font };
  sliceDataCache.set(slice.key, entry);
  return entry;
}

function findInLang(codePoint, lang) {
  const slices = getSliceIndex(lang);
  for (const slice of slices) {
    for (const [start, end] of slice.ranges) {
      if (codePoint >= start && codePoint <= end) {
        const loaded = loadSliceData(slice);
        if (loaded.font.glyphForCodePoint(codePoint).id !== 0) {
          return loaded;
        }
      }
    }
  }
  return null;
}

export function cjkPreferenceForFont(fontId = "noto-sans-sc") {
  return fontId === "noto-sans-jp" ? "jp" : "sc";
}

export function findCjkSlice(codePoint, preference = "sc") {
  const order = preference === "jp" ? ["jp", "sc"] : ["sc", "jp"];
  for (const lang of order) {
    const found = findInLang(codePoint, lang);
    if (found) return found;
  }
  return null;
}

export function cjkSupportsCodePoint(codePoint) {
  return findCjkSlice(codePoint, "sc") !== null;
}

export async function cjkCssRules(characters, familyName, preference = "sc") {
  const groups = new Map();
  for (const ch of characters) {
    const cp = ch.codePointAt(0);
    if (cp === undefined || cp <= 0x024f) continue;
    const slice = findCjkSlice(cp, preference);
    if (!slice) continue;
    if (!groups.has(slice.key)) {
      groups.set(slice.key, { slice, chars: new Set() });
    }
    groups.get(slice.key).chars.add(ch);
  }
  if (groups.size === 0) return "";

  const rules = await Promise.all(
    [...groups.values()].map(async ({ slice, chars }) => {
      const charStr = [...chars].sort().join("");
      const cacheKey = \`\${slice.key}:\${charStr}\`;
      let cutBytes;
      if (subsetCache.has(cacheKey)) {
        cutBytes = await subsetCache.get(cacheKey);
      } else {
        const promise = subsetFont(slice.bytes, charStr, { targetFormat: "woff2" });
        promise.catch(() => subsetCache.delete(cacheKey));
        subsetCache.set(cacheKey, promise);
        if (subsetCache.size > SUBSET_CACHE_LIMIT) {
          subsetCache.delete(subsetCache.keys().next().value);
        }
        cutBytes = await promise;
      }
      const rangeList = [...chars]
        .map((c) => "U+" + c.codePointAt(0).toString(16).toUpperCase())
        .join(",");
      return \`@font-face{font-family:\${familyName};src:url(data:font/woff2;base64,\${cutBytes.toString("base64")}) format('woff2');font-style:normal;font-weight:100 900;unicode-range:\${rangeList}}\`;
    }),
  );
  return rules.join("");
}

// Create a TrueType variation-instanced fontkit Font for accurate vector outlining at a given weight.
const outlineFontCache = new Map();
export async function getCjkOutlineFont(slice, chars, weight = 400) {
  const clampedWeight = Math.max(100, Math.min(900, Number(weight) || 400));
  const charStr = [...new Set(chars)].sort().join("");
  const key = \`\${slice.key}:\${clampedWeight}:\${charStr}\`;
  if (outlineFontCache.has(key)) return outlineFontCache.get(key);
  const ttfBytes = await subsetFont(slice.bytes, charStr, { targetFormat: "truetype" });
  const base = createFont(ttfBytes);
  const font = typeof base.getVariation === "function" ? base.getVariation({ wght: clampedWeight }) : base;
  outlineFontCache.set(key, font);
  if (outlineFontCache.size > 256) {
    outlineFontCache.delete(outlineFontCache.keys().next().value);
  }
  return font;
}
`;

const FONT_FAMILIES_JS = `// Bundled font families extended with Noto Sans SC & Noto Sans JP for full CJK support.
const FONT_FAMILIES = Object.freeze([
  { id: "noto-sans-sc", cssName: "Noto Sans SC", packageName: "@fontsource/inter", filePrefix: "inter", cjkPreference: "sc" },
  { id: "noto-sans-jp", cssName: "Noto Sans JP", packageName: "@fontsource/inter", filePrefix: "inter", cjkPreference: "jp" },
  { id: "inter", cssName: "Inter", packageName: "@fontsource/inter", filePrefix: "inter", cjkPreference: "sc" },
  { id: "source-sans-3", cssName: "Source Sans 3", packageName: "@fontsource/source-sans-3", filePrefix: "source-sans-3", cjkPreference: "sc" },
  { id: "archivo", cssName: "Archivo", packageName: "@fontsource/archivo", filePrefix: "archivo", cjkPreference: "sc" },
  { id: "barlow-condensed", cssName: "Barlow Condensed", packageName: "@fontsource/barlow-condensed", filePrefix: "barlow-condensed", cjkPreference: "sc" },
].map(Object.freeze));

export const FONT_IDS = Object.freeze(FONT_FAMILIES.map((family) => family.id));

export const FONT_SUBSETS = Object.freeze([
  {
    id: "latin",
    unicodeRange: "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  },
  {
    id: "latin-ext",
    unicodeRange: "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
  },
].map(Object.freeze));

const SUBSET_RANGES = new Map(FONT_SUBSETS.map(({ id, unicodeRange }) => [id, unicodeRange.split(",").map((range) => {
  const [start, end = start] = range.replace(/^U\\+/, "").split("-").map((hex) => Number.parseInt(hex, 16));
  return Object.freeze([start, end]);
})]));

export const subsetCovers = (subsetId, codePoint) => SUBSET_RANGES.get(subsetId).some(([start, end]) => codePoint >= start && codePoint <= end);

export function fontSubsetsFor(text) {
  const [primary] = FONT_SUBSETS;
  const needed = new Set([primary.id]);
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (subsetCovers(primary.id, codePoint)) continue;
    const subset = FONT_SUBSETS.find(({ id }) => subsetCovers(id, codePoint));
    if (subset) needed.add(subset.id);
  }
  return needed;
}

export function fontFamily(id = "noto-sans-sc") {
  const family = FONT_FAMILIES.find((candidate) => candidate.id === id);
  if (!family) throw new RangeError(\`Unsupported font family: \${id}\`);
  return family;
}

export function fontIdForCssName(cssName) {
  const family = FONT_FAMILIES.find((candidate) => candidate.cssName.toLowerCase() === cssName.toLowerCase());
  if (!family) throw new RangeError(\`Unsupported font family: \${cssName}\`);
  return family.id;
}

export function resolveFont(id = "noto-sans-sc") {
  const { cssName } = fontFamily(id);
  return { id, cssName };
}
`;

const FONT_REGISTRY_JS = `import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { create as createFont } from "fontkit";
import { FONT_WEIGHTS } from "../text/type-scale.js";
import { FONT_IDS, FONT_SUBSETS, fontFamily, fontSubsetsFor, subsetCovers } from "./font-families.js";
import { cjkSupportsCodePoint } from "./cjk-support.js";

export const FONT_FACE_WEIGHTS = Object.freeze([200, 300, 400, 500, 600, 700, 800, 900]);
export const EMBEDDED_FONT_WEIGHTS = Object.freeze(Object.values(FONT_WEIGHTS));
export const IGNORED_CODE_POINTS = Object.freeze([0x200d, 0xfe0e, 0xfe0f]);

const commonCoverage = new Map();
let coverageFaces;

function bundledCoverage() {
  if (coverageFaces) return coverageFaces;
  const uniquePackages = new Map();
  for (const id of FONT_IDS) {
    const fam = fontFamily(id);
    if (!uniquePackages.has(fam.packageName)) uniquePackages.set(fam.packageName, fam);
  }
  coverageFaces = [...uniquePackages.values()].flatMap((family) => FONT_FACE_WEIGHTS.map((weight) => {
    return new Map(FONT_SUBSETS.map(({ id: subset }) => {
      const url = import.meta.resolve(\`\${family.packageName}/files/\${family.filePrefix}-\${subset}-\${weight}-normal.woff2\`);
      const font = createFont(readFileSync(fileURLToPath(url)));
      return [subset, new Set(font.characterSet)];
    }));
  }));
  return coverageFaces;
}

export function unsupportedCharacter(text) {
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (IGNORED_CODE_POINTS.includes(codePoint)) continue;
    if (character === "\\n" || character === "\\r" || character === "\\t") continue;
    if (FONT_SUBSETS.some(({ id }) => subsetCovers(id, codePoint))) {
      if (!commonCoverage.has(codePoint)) {
        const subsets = fontSubsetsFor(character);
        const inLatin = bundledCoverage().every((face) => [...subsets].some((subset) => face.get(subset).has(codePoint)));
        commonCoverage.set(codePoint, inLatin || cjkSupportsCodePoint(codePoint));
      }
      if (commonCoverage.get(codePoint)) continue;
    }
    if (!commonCoverage.has(codePoint)) {
      commonCoverage.set(codePoint, cjkSupportsCodePoint(codePoint));
    }
    if (!commonCoverage.get(codePoint)) return character;
  }
  return null;
}

export async function loadFontFaces(id = "noto-sans-sc", weights = Object.values(FONT_WEIGHTS)) {
  const font = fontFamily(id);
  if (weights.some(weight => !FONT_FACE_WEIGHTS.includes(weight))) throw new RangeError("Unsupported font weight");
  return Promise.all(FONT_SUBSETS.flatMap((subset) => weights.map(async (weight) => {
    const fontUrl = import.meta.resolve(\`\${font.packageName}/files/\${font.filePrefix}-\${subset.id}-\${weight}-normal.woff2\`);
    const bytes = await readFile(fileURLToPath(fontUrl));
    return {
      weight,
      subset: subset.id,
      unicodeRange: subset.unicodeRange,
      bytes,
      hash: createHash("sha256").update(bytes).digest("hex"),
    };
  })));
}
`;

const LAYOUT_FONTS_JS = `import { create as createFont } from "fontkit";
import { FONT_FACE_WEIGHTS, IGNORED_CODE_POINTS, loadFontFaces } from "./font-registry.js";
import { cjkPreferenceForFont, findCjkSlice } from "./cjk-support.js";

export async function loadLayoutFonts(fontId) {
  const fonts = new Map();
  const preference = cjkPreferenceForFont(fontId);
  for (const { weight, bytes } of await loadFontFaces(fontId, FONT_FACE_WEIGHTS)) {
    const list = fonts.get(weight) ?? [];
    list.push({ font: createFont(bytes), bytes, isCjk: false, preference });
    list.cjkPreference = preference;
    fonts.set(weight, list);
  }
  return fonts;
}

export const TRACKED_TEXT_OFF_FEATURES = Object.freeze(["liga", "clig"]);

export function fontRuns(text, subsetFaces, cssName) {
  const runs = [];
  let offset = 0;
  const preference = subsetFaces?.cjkPreference || (cssName === "Noto Sans JP" ? "jp" : "sc");
  for (const character of text) {
    const start = offset;
    offset += character.length;
    const codePoint = character.codePointAt(0);
    const previous = runs.at(-1);
    let face = IGNORED_CODE_POINTS.includes(codePoint) && previous
      ? previous.face
      : subsetFaces.find((candidate) => candidate.font.glyphForCodePoint(codePoint).id !== 0);

    if (!face && !IGNORED_CODE_POINTS.includes(codePoint)) {
      const cjkSlice = findCjkSlice(codePoint, preference);
      if (cjkSlice) {
        face = { font: cjkSlice.font, bytes: cjkSlice.bytes, slice: cjkSlice, isCjk: true };
      }
    }

    if (!face) {
      if (IGNORED_CODE_POINTS.includes(codePoint)) continue;
      // Graceful fallback to primary face space/replacement glyph metrics rather than hard crashing on rare symbols
      face = subsetFaces[0];
    }
    if (previous?.face === face || (previous?.face?.slice && face?.slice && previous.face.slice.key === face.slice.key)) {
      previous.text += character;
    } else {
      runs.push({ face, text: character, start });
    }
  }
  return runs;
}
`;

const FONT_CSS_JS = `import { create as createFont } from "fontkit";
import subsetFont from "subset-font";
import { FONT_SUBSETS, fontSubsetsFor, resolveFont } from "./font-families.js";
import { EMBEDDED_FONT_WEIGHTS, FONT_FACE_WEIGHTS, loadFontFaces } from "./font-registry.js";
import { cjkCssRules, cjkPreferenceForFont } from "./cjk-support.js";

const [PRIMARY_SUBSET] = FONT_SUBSETS;
const SUBSET_CACHE_SIZE = 256;
const UNDRAWN_ELEMENTS = /<(title|desc|style|metadata)\\b[^>]*>[\\s\\S]*?<\\/\\1>/gi;
const NAMED_ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

function weightsFor(markup) {
  const used = [...markup.matchAll(/font-weight(?:\\s*=\\s*["'](\\d+)["']|\\s*:\\s*(\\d+)\\b)/g)].map((match) => Number(match[1] ?? match[2]));
  return new Set([...EMBEDDED_FONT_WEIGHTS, ...used]);
}

function drawnCharacters(markup) {
  if (markup.includes("<![CDATA[")) throw new TypeError("SVG markup with CDATA sections cannot embed subset fonts");
  const text = markup
    .replace(/<!--[\\s\\S]*?-->/g, "")
    .replace(UNDRAWN_ELEMENTS, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&(?:#x([0-9a-f]+)|#(\\d+)|([a-z]+));/gi, (entity, hex, decimal, name) => {
      if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? entity;
      return String.fromCodePoint(hex ? Number.parseInt(hex, 16) : Number(decimal));
    });
  return [...new Set(text)].sort().join("");
}

export async function createFontCss(fontId = "noto-sans-sc") {
  const { cssName } = resolveFont(fontId);
  const preference = cjkPreferenceForFont(fontId);
  const familyName = fontId === "inter" ? cssName : \`'\${cssName}'\`;
  const faces = (await loadFontFaces(fontId, FONT_FACE_WEIGHTS))
    .sort((a, b) => Number(a.subset === PRIMARY_SUBSET.id) - Number(b.subset === PRIMARY_SUBSET.id))
    .map((face) => ({ ...face, font: createFont(face.bytes) }));
  const fallbackCjk = preference === "jp" ? "'Noto Sans JP', 'Noto Sans SC'" : "'Noto Sans SC', 'Noto Sans JP'";
  const familyRule = \`svg{font-family:\${familyName}, \${fallbackCjk}, sans-serif}\`;
  const subsets = new Map();

  function subsetFace({ weight, subset, bytes }, characters) {
    const key = \`\${subset}-\${weight}-\${characters}\`;
    if (subsets.has(key)) {
      const cut = subsets.get(key);
      subsets.delete(key);
      subsets.set(key, cut);
      return cut;
    }
    const cut = subsetFont(bytes, characters, { targetFormat: "woff2" });
    cut.catch(() => subsets.delete(key));
    subsets.set(key, cut);
    if (subsets.size > SUBSET_CACHE_SIZE) subsets.delete(subsets.keys().next().value);
    return cut;
  }

  const outlined = (font, character) => {
    const glyph = font.glyphForCodePoint(character.codePointAt(0));
    return glyph.id !== 0 && glyph.path.commands.length > 0;
  };
  const anchors = new Map(faces.map((face) => {
    for (let codePoint = 0x21; codePoint <= 0x10ffff; codePoint++) {
      if (outlined(face.font, String.fromCodePoint(codePoint))) return [face, String.fromCodePoint(codePoint)];
    }
    throw new RangeError(\`\${cssName} \${face.subset} \${face.weight} has no outlined glyph\`);
  }));
  const cutCharacters = (face, characters) => [...characters].some((character) => outlined(face.font, character)) ? characters : characters + anchors.get(face);

  return async function cssFor(markup) {
    const characters = drawnCharacters(markup);
    const needed = fontSubsetsFor(characters);
    const weights = weightsFor(markup);
    const latinRules = await Promise.all(
      faces
        .filter(({ subset, weight }) => needed.has(subset) && weights.has(weight))
        .map(async (face) => {
          const bytes = await subsetFace(face, cutCharacters(face, characters));
          const range = face.subset === PRIMARY_SUBSET.id ? "" : \`;unicode-range:\${face.unicodeRange}\`;
          return \`@font-face{font-family:\${familyName};src:url(data:font/woff2;base64,\${bytes.toString("base64")}) format('woff2');font-style:normal;font-weight:\${face.weight}\${range}}\`;
        }),
    );
    const cjkRules = await cjkCssRules(characters, familyName, preference);
    return \`\${latinRules.join("")}\${cjkRules}\${familyRule}\`;
  };
}
`;

const WRAP_TEXT_JS = `import { TextFitError } from "./text-fit-error.js";

// CJK Kinsoku Shori rules:
// Line-start prohibited (避头标点): cannot begin a wrapped line; stays bound to previous unit.
const NO_LINE_START = /^[。、，．,.！？!?;；：:）」】》』”’〉〕〗〙〛）］｝ー々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮ・…—～〜％%℃°′″]$/;
// Line-end prohibited (避尾标点): cannot be stranded alone at line end; stays bound to following unit.
const NO_LINE_END = /^[(\\[「【《『“‘〈〔〖〘〚（［｛¥￥$£€]$/;
// CJK Unified Ideographs, Kana, CJK Symbols/Punctuation, Halfwidth/Fullwidth Forms
const IS_CJK_CHAR = /[\\u2E80-\\u2FFF\\u3000-\\u303F\\u3040-\\u309F\\u30A0-\\u30FF\\u31F0-\\u31FF\\u3400-\\u4DBF\\u4E00-\\u9FFF\\uF900-\\uFAFF\\uFE30-\\uFE4F\\uFF00-\\uFFEF]/;

function breakWord(word, maxWidth, style, measureText) {
  const pieces = [];
  let piece = "";
  for (const character of word) {
    const candidate = piece + character;
    if (measureText(candidate, style) <= maxWidth || !piece) piece = candidate;
    else {
      pieces.push(piece);
      piece = character;
    }
  }
  return piece ? [...pieces, piece] : pieces;
}

const segmentsOf = (word) => word.match(/[^-/]*[-/]+|[^-/]+$/g);
const ELLIPSIS = "\\u2026";

function truncateLines(lines, maxLines, maxWidth, style, measureText) {
  if (lines.length <= maxLines) return lines;
  let characters = [...lines[maxLines - 1]];
  const ending = () => \`\${characters.join("").trimEnd()}\${ELLIPSIS}\`;
  while (characters.length && maxWidth !== undefined && measureText(ending(), style) > maxWidth) characters = characters.slice(0, -1);
  return [...lines.slice(0, maxLines - 1), ending()];
}

// Tokenize a paragraph into breakable units respecting Latin word integrity,
// CJK character boundaries, and both line-start (避头) & line-end (避尾) kinsoku rules.
function tokenizeParagraph(paragraph) {
  const raw = [];
  let pendingSpace = false;
  let latinBuf = "";

  const flushLatin = () => {
    if (!latinBuf) return;
    raw.push({ text: latinBuf, spaceBefore: pendingSpace, isCjk: false });
    latinBuf = "";
    pendingSpace = false;
  };

  for (const ch of paragraph) {
    if (/\\s/.test(ch)) {
      flushLatin();
      if (raw.length > 0) pendingSpace = true;
      continue;
    }
    if (IS_CJK_CHAR.test(ch) || NO_LINE_START.test(ch) || NO_LINE_END.test(ch)) {
      // Keep ASCII punctuation inside Latin words when surrounded by Latin letters/digits (e.g. "v2.1", "a,b" or "(API)")
      if (!IS_CJK_CHAR.test(ch) && latinBuf) {
        if (NO_LINE_END.test(ch)) {
          flushLatin();
          raw.push({ text: ch, spaceBefore: pendingSpace, isCjk: true });
          pendingSpace = false;
        } else {
          latinBuf += ch;
        }
        continue;
      }
      flushLatin();
      raw.push({ text: ch, spaceBefore: pendingSpace, isCjk: true });
      pendingSpace = false;
    } else {
      latinBuf += ch;
    }
  }
  flushLatin();

  if (raw.length === 0) return [];

  // Pass 1: Bind NO_LINE_END (避尾标点 like 「 ( 【 《 『 “ ‘) to the following token
  const pass1 = [];
  for (let i = 0; i < raw.length; i++) {
    const curr = raw[i];
    if (curr.text.length === 1 && NO_LINE_END.test(curr.text) && i + 1 < raw.length) {
      const next = raw[i + 1];
      raw[i + 1] = {
        text: curr.text + (next.spaceBefore ? " " : "") + next.text,
        spaceBefore: curr.spaceBefore,
        isCjk: curr.isCjk || next.isCjk,
      };
    } else {
      pass1.push(curr);
    }
  }

  // Pass 2: Bind NO_LINE_START (避头标点 like 。 、 ， ！ ？ ） 」 】 》) to the preceding token
  const tokens = [];
  for (const curr of pass1) {
    if (curr.text.length === 1 && NO_LINE_START.test(curr.text) && tokens.length > 0 && !curr.spaceBefore) {
      tokens[tokens.length - 1].text += curr.text;
    } else {
      tokens.push({ ...curr });
    }
  }

  return tokens;
}

const LONG_WORD_MODES = Object.freeze(["reject", "segments", "break"]);

export function wrapText(text, { maxWidth, style, measureText, longWords = "reject", maxLines }) {
  if (!LONG_WORD_MODES.includes(longWords)) throw new RangeError(\`Unsupported longWords mode: \${longWords}\`);
  if (maxLines !== undefined && (!Number.isInteger(maxLines) || maxLines < 1)) throw new RangeError("maxLines must be a positive whole number");
  const lines = [];

  for (const paragraph of String(text ?? "").split("\\n")) {
    const tokens = tokenizeParagraph(paragraph);
    if (!tokens.length) continue;
    if (maxWidth === undefined) {
      lines.push(tokens.map((t, idx) => (idx > 0 && t.spaceBefore ? " " : "") + t.text).join(""));
      continue;
    }

    let line = "";
    for (const token of tokens) {
      const word = token.text;
      const wordWidth = measureText(word, style);

      if (wordWidth > maxWidth) {
        // For CJK tokens or when breaking is allowed, gracefully break by character instead of rejecting
        if (longWords === "reject" && !token.isCjk) {
          throw new TextFitError(\`Unbreakable word "\${word}" (\${wordWidth.toFixed(1)}px) exceeds available width of \${maxWidth}px\`);
        }
        const effectiveMode = token.isCjk ? "break" : longWords;
        segmentsOf(word).forEach((segment, index) => {
          const sep = line && index === 0 && token.spaceBefore ? " " : "";
          const candidate = line ? \`\${line}\${sep}\${segment}\` : segment;
          if (measureText(candidate, style) <= maxWidth) {
            line = candidate;
            return;
          }
          if (line) lines.push(line);
          const segmentWidth = measureText(segment, style);
          if (effectiveMode === "segments" && segmentWidth > maxWidth) {
            const part = segment === word ? \`Word "\${word}" is\` : \`Word "\${word}" splits at its hyphens and slashes, but "\${segment}" is\`;
            throw new TextFitError(\`\${part} \${segmentWidth.toFixed(1)}px wide, wider than the \${maxWidth}px line; widen the line or shorten the word\`);
          }
          const pieces = breakWord(segment, maxWidth, style, measureText);
          lines.push(...pieces.slice(0, -1));
          line = pieces.at(-1);
        });
        continue;
      }

      const sep = line && token.spaceBefore ? " " : "";
      const candidate = line ? \`\${line}\${sep}\${word}\` : word;
      if (!line || measureText(candidate, style) <= maxWidth) {
        line = candidate;
      } else {
        lines.push(line);
        line = word;
      }
    }
    if (line) lines.push(line);
  }
  return maxLines === undefined ? lines : truncateLines(lines, maxLines, maxWidth, style, measureText);
}
`;

export function patchSvgDiagramCjk() {
  if (!existsSync(SVGDIAGRAM_DIST)) {
    throw new Error(`svgdiagram-ai dist directory not found at ${SVGDIAGRAM_DIST}`);
  }
  writeFileSync(resolve(SVGDIAGRAM_DIST, "fonts", "cjk-support.js"), CJK_SUPPORT_JS, "utf8");
  writeFileSync(resolve(SVGDIAGRAM_DIST, "fonts", "font-families.js"), FONT_FAMILIES_JS, "utf8");
  writeFileSync(resolve(SVGDIAGRAM_DIST, "fonts", "font-registry.js"), FONT_REGISTRY_JS, "utf8");
  writeFileSync(resolve(SVGDIAGRAM_DIST, "fonts", "layout-fonts.js"), LAYOUT_FONTS_JS, "utf8");
  writeFileSync(resolve(SVGDIAGRAM_DIST, "fonts", "font-css.js"), FONT_CSS_JS, "utf8");
  writeFileSync(resolve(SVGDIAGRAM_DIST, "text", "wrap-text.js"), WRAP_TEXT_JS, "utf8");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  patchSvgDiagramCjk();
  console.log("[KakuSVG] Patched svgdiagram-ai with Noto Sans SC/JP CJK font engine & Kinsoku line wrapping.");
}
