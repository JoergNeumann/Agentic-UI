import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import {
  McpServer,
  type CallToolResult,
  type ReadResourceResult,
} from "@modelcontextprotocol/server";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { formatHsl, formatRgb, parseColor, rgbToHex, rgbToHsl } from "./src/color.js";

// Works from source (server.ts via tsx) and compiled (dist/server.js).
const SERVER_FILE = fileURLToPath(import.meta.url);
const DIST_DIR = SERVER_FILE.endsWith(".ts")
  ? path.join(path.dirname(SERVER_FILE), "dist")
  : path.dirname(SERVER_FILE);

const DEFAULT_COLOR = "#3b82f6";

export function createServer(): McpServer {
  const server = new McpServer({ name: "Color Picker", version: "1.0.0" });

  const resourceUri = "ui://color-picker/mcp-app.html";

  registerAppTool(server,
    "pick-color",
    {
      title: "Pick Color",
      description:
        "Opens an interactive color picker so the user can choose a color visually. " +
        "Optionally pre-select a color (hex, rgb() or hsl()) and show a short prompt. " +
        "The user's final choice is sent back to the conversation as a message.",
      inputSchema: z.object({
        initialColor: z.string().optional()
          .describe("Color to pre-select, e.g. '#ff8800', 'rgb(255,136,0)' or 'hsl(32,100%,50%)'"),
        prompt: z.string().optional()
          .describe("Short instruction shown above the picker, e.g. 'Choose a brand accent color'"),
      }),
      outputSchema: z.object({
        hex: z.string(),
        rgb: z.object({ r: z.number(), g: z.number(), b: z.number() }),
        hsl: z.object({ h: z.number(), s: z.number(), l: z.number() }),
        prompt: z.string().optional(),
      }),
      _meta: { ui: { resourceUri } },
    },
    async ({ initialColor, prompt }): Promise<CallToolResult> => {
      const parsed = initialColor ? parseColor(initialColor) : null;
      const rgb = parsed ?? parseColor(DEFAULT_COLOR)!;
      const hex = rgbToHex(rgb);
      const hsl = rgbToHsl(rgb);

      const note = initialColor && !parsed
        ? ` (could not parse "${initialColor}", using default)`
        : "";

      return {
        content: [{
          type: "text",
          text: `Color picker opened with ${hex} — ${formatRgb(rgb)}, ${formatHsl(hsl)}${note}. ` +
            "Wait for the user to confirm a color in the picker.",
        }],
        structuredContent: { hex, rgb, hsl, ...(prompt ? { prompt } : {}) },
      };
    },
  );

  registerAppResource(server,
    resourceUri,
    resourceUri,
    { mimeType: RESOURCE_MIME_TYPE },
    async (): Promise<ReadResourceResult> => {
      const html = await fs.readFile(path.join(DIST_DIR, "mcp-app.html"), "utf-8");
      return {
        contents: [{ uri: resourceUri, mimeType: RESOURCE_MIME_TYPE, text: html }],
      };
    },
  );

  return server;
}
