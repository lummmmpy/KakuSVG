import { GoogleGenAI } from "@google/genai";
import { CURATED_PRESETS, translateCjkSearchQuery } from "./cjk-presets.ts";

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured on the server.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return aiClient;
}

export function getConfiguredModel(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-helium";
}

function detectLanguage(prompt: string, targetLanguage: "auto" | "zh" | "ja"): "zh" | "ja" {
  if (targetLanguage === "zh" || targetLanguage === "ja") return targetLanguage;
  // Detect Japanese hiragana or katakana
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(prompt)) return "ja";
  return "zh";
}

function extractJson(text: string | undefined): any {
  const cleaned = (text ?? "").trim();
  if (!cleaned) throw new Error("AI returned an empty response.");
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : cleaned;
  return JSON.parse(candidate);
}

export interface AiGenerateRequest {
  prompt: string;
  mode: "auto" | "current";
  currentDesignId?: string;
  targetLanguage?: "auto" | "zh" | "ja";
  style?: "clean" | "mono" | "color";
  appearance?: "light" | "dark";
  background?: string;
  palette?: string[];
  font?: string;
}

export interface AiGenerateResult {
  designId: string;
  parameters: Record<string, unknown>;
  font: string;
  language: "zh" | "ja";
  model: string;
  rationale: string;
  svg: string;
  width: number;
  height: number;
  repaired: boolean;
}

export async function generateDiagramWithAi(
  req: AiGenerateRequest,
  sdk: {
    listDesigns: (opts?: any) => Promise<{ designs: any[]; total: number }>;
    getDesign: (id: string) => Promise<any>;
    renderDiagram: (input: any) => Promise<any>;
  },
): Promise<AiGenerateResult> {
  const ai = getAiClient();
  const model = getConfiguredModel();
  const prompt = String(req.prompt ?? "").trim();
  if (!prompt) {
    throw new Error("Please enter a diagram description.");
  }

  const language = detectLanguage(prompt, req.targetLanguage ?? "auto");
  const font = req.font || (language === "ja" ? "noto-sans-jp" : "noto-sans-sc");

  let selectedDesignId = req.currentDesignId || "architecture-layered-bands-logo-service-cards";
  let rationale = language === "ja" ? "現在選択中のテンプレートを使用しました。" : "基于当前选中模板生成。";

  // Step 1: When in "auto" mode, select the best template from candidates
  if (req.mode === "auto") {
    const mappedQuery = translateCjkSearchQuery(prompt);
    const searchRes = await sdk.listDesigns({ query: mappedQuery, limit: 18 });

    // Merge curated presets + search matches (deduped)
    const candidateMap = new Map<string, { id: string; title: string; description: string; categories: string[] }>();
    for (const p of CURATED_PRESETS) {
      candidateMap.set(p.designId, {
        id: p.designId,
        title: `${p.zhTitle} / ${p.jaTitle}`,
        description: p.zhDescription,
        categories: [p.group],
      });
    }
    for (const d of searchRes.designs) {
      if (!candidateMap.has(d.id)) {
        candidateMap.set(d.id, {
          id: d.id,
          title: d.title,
          description: d.description,
          categories: d.categories,
        });
      }
    }

    const candidates = [...candidateMap.values()].slice(0, 22);
    const pickInteraction = await ai.interactions.create({
      model,
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction:
        "You are an expert information designer selecting the single best SVG diagram template ID from the provided candidate list. Always pick an exact designId from the candidates.",
      input: `User request:\n${prompt}\n\nCandidate templates:\n${candidates
        .map((c) => `- ${c.id}: ${c.title} — ${c.description} [${c.categories.join(", ")}]`)
        .join("\n")}\n\nChoose the single best template ID and give a brief 1-sentence reason in ${language === "ja" ? "Japanese" : "Simplified Chinese"}.`,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            designId: { type: "string", description: "Exact template id from the candidate list." },
            rationale: { type: "string", description: "Short 1-sentence explanation." },
          },
          required: ["designId", "rationale"],
        },
      },
    });

    const pick = extractJson(pickInteraction.output_text);
    if (pick?.designId && candidateMap.has(pick.designId)) {
      selectedDesignId = pick.designId;
      rationale = pick.rationale || rationale;
    }
  }

  // Step 2: Load exact schema, guidance, and example for the chosen template
  const designInfo = await sdk.getDesign(selectedDesignId);
  const langInstruction =
    language === "ja"
      ? "Write ALL user-facing text labels, titles, subtexts, and descriptions in natural, concise Japanese (日本語). Technical product names like React, PostgreSQL, API may stay in English."
      : "Write ALL user-facing text labels, titles, subtexts, and descriptions in natural, concise Simplified Chinese (简体中文). Technical product names like React, PostgreSQL, API may stay in English.";

  const systemInstruction = [
    "You are an expert diagram data author for svgdiagram.",
    langInstruction,
    "CRITICAL RULES:",
    "1. Output ONLY valid JSON matching the exact structure of the template example and parameterSchema.",
    "2. Keep titles concise (under 18 CJK characters) and descriptions compact (under 36 CJK characters) so they fit cleanly without overflowing diagram boxes.",
    "3. For icon fields, ONLY use valid icon IDs like 'tabler:server', 'tabler:shield-lock', 'tabler:database', 'tabler:rocket', 'tabler:search', 'tabler:users', 'tabler:chart-line', 'tabler:code', 'tabler:bolt', 'tabler:credit-card', 'tabler:shopping-cart', 'tabler:device-mobile', 'tabler:cloud', 'tabler:key', 'tabler:target', 'tabler:check', 'thesvg-color:react-light', 'thesvg-color:postgresql', 'thesvg-color:redis', 'thesvg-color:docker', 'thesvg-color:kubernetes'.",
    "4. Every edge 'from' and 'to' MUST reference an existing node 'id'; every node 'layer' MUST match an existing layer 'name'; every initiative 'lane' MUST match an existing lane 'name' and 'start'/'end' MUST match entries in 'periods'.",
    designInfo.guidance ? `Template guidance:\n${designInfo.guidance}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const generateParams = async (repairError?: string, previousParams?: unknown) => {
    const promptParts = [
      `Template ID: ${selectedDesignId}`,
      `Template Title: ${designInfo.design.title}`,
      `Reference valid JSON example (follow this exact key structure):\n${JSON.stringify(designInfo.example, null, 2)}`,
      `Parameter JSON Schema:\n${JSON.stringify(designInfo.parameterSchema)}`,
      `User request:\n${prompt}`,
    ];
    if (repairError && previousParams) {
      promptParts.push(
        `The previous JSON failed deterministic SVG layout validation with this error:\n${repairError}\n\nPrevious JSON:\n${JSON.stringify(previousParams)}\n\nPlease fix the error (for example, shorten long labels or fix invalid references/counts) and return the corrected complete JSON parameters object.`,
      );
    }

    const interaction = await ai.interactions.create({
      model,
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction: systemInstruction,
      input: promptParts.join("\n\n"),
      response_format: {
        type: "text",
        mime_type: "application/json",
      },
    });
    return extractJson(interaction.output_text);
  };

  let parameters = await generateParams();
  let repaired = false;

  const tryRender = async (params: Record<string, unknown>) => {
    return sdk.renderDiagram({
      design: selectedDesignId,
      font,
      style: req.style || "clean",
      appearance: req.appearance || "light",
      background: req.background,
      palette: req.palette,
      parameters: params,
    });
  };

  let rendered;
  try {
    rendered = await tryRender(parameters);
  } catch (err: any) {
    // Auto-repair once using the exact layout/validation error message
    const errMsg = err instanceof Error ? err.message : String(err);
    parameters = await generateParams(errMsg, parameters);
    repaired = true;
    rendered = await tryRender(parameters);
  }

  return {
    designId: selectedDesignId,
    parameters,
    font,
    language,
    model,
    rationale,
    svg: rendered.svg,
    width: rendered.width,
    height: rendered.height,
    repaired,
  };
}
