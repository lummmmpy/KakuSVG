declare module "svgdiagram-ai" {
  export const DEFAULT_LIBRARY_DIRECTORY: string;
  export const STYLE_IDS: readonly string[];
  export const APPEARANCE_IDS: readonly string[];
  export const DESIGN_CATEGORY_IDS: readonly string[];
  export const FALLBACK_ICON: string;
  export const FEATURED_DESIGN_IDS: readonly string[];
  export const FONT_IDS: readonly string[];

  export function listDesigns(options?: {
    query?: string;
    category?: string;
    offset?: number;
    limit?: number;
    libraryDirectory?: string;
  }): Promise<{ designs: any[]; total: number }>;

  export function getDesign(
    id: string,
    options?: { libraryDirectory?: string },
  ): Promise<{
    design: any;
    parameterSchema: Record<string, any>;
    guidance?: string;
    example: Record<string, unknown>;
  }>;

  export function searchIcons(
    query: string,
    options?: { limit?: number },
  ): { icons: Array<{ id: string; set: string }>; sets: any[] };

  export function renderDiagram(
    input: Record<string, any>,
    options?: { libraryDirectory?: string },
  ): Promise<{
    svg: string;
    width: number;
    height: number;
    design: string;
    title: string;
    repairs: string[];
  }>;
}
