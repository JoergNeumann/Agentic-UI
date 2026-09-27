/**
 * @file Color picker MCP App (vanilla TS).
 */
import {
  App,
  applyDocumentTheme,
  applyHostFonts,
  applyHostStyleVariables,
  type McpUiHostContext,
} from "@modelcontextprotocol/ext-apps";
import {
  formatHsl,
  formatRgb,
  hsvToRgb,
  parseColor,
  prefersDarkText,
  rgbToHex,
  rgbToHsl,
  rgbToHsv,
  type Hsv,
  type Rgb,
} from "./color.js";
import "./global.css";
import "./mcp-app.css";

const PRESETS = [
  "#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16",
  "#22c55e", "#10b981", "#14b8a6", "#06b6d4", "#0ea5e9",
  "#3b82f6", "#6366f1", "#8b5cf6", "#a855f7", "#d946ef",
  "#ec4899", "#f43f5e", "#78716c", "#1f2937", "#ffffff",
];

// ---- DOM ----
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const mainEl = document.querySelector(".main") as HTMLElement;
const promptEl = $("prompt");
const svEl = $("sv");
const svThumb = $("sv-thumb");
const hueEl = $<HTMLInputElement>("hue");
const swatchEl = $("swatch");
const hexEl = $<HTMLInputElement>("hex");
const rgbEl = $("rgb");
const hslEl = $("hsl");
const presetsEl = $("presets");
const confirmBtn = $<HTMLButtonElement>("confirm");
const eyedropperBtn = $<HTMLButtonElement>("eyedropper");
const statusEl = $("status");

// ---- State (HSV is the source of truth so hue survives greys/black) ----
let hsv: Hsv = rgbToHsv(parseColor("#3b82f6")!);

const currentRgb = (): Rgb => hsvToRgb(hsv);

function render(opts: { skipHexInput?: boolean } = {}) {
  const rgb = currentRgb();
  const hex = rgbToHex(rgb);
  const hsl = rgbToHsl(rgb);

  svEl.style.setProperty("--hue-color", `hsl(${hsv.h}, 100%, 50%)`);
  svThumb.style.left = `${hsv.s * 100}%`;
  svThumb.style.top = `${(1 - hsv.v) * 100}%`;
  svThumb.style.background = hex;
  svEl.setAttribute("aria-valuetext", hex);
  hueEl.value = String(Math.round(hsv.h));

  swatchEl.style.background = hex;
  if (!opts.skipHexInput) {
    hexEl.value = hex;
    hexEl.removeAttribute("aria-invalid");
  }
  rgbEl.textContent = formatRgb(rgb);
  hslEl.textContent = formatHsl(hsl);

  confirmBtn.style.setProperty("--btn-bg", hex);
  confirmBtn.style.setProperty("--btn-fg", prefersDarkText(rgb) ? "#111" : "#fff");
}

function setColor(rgb: Rgb, opts?: { skipHexInput?: boolean }) {
  const next = rgbToHsv(rgb);
  // Keep the current hue for achromatic colors so the square doesn't jump to red.
  if (next.s === 0 || next.v === 0) next.h = hsv.h;
  hsv = next;
  render(opts);
  scheduleContextUpdate();
}

function setColorFromString(value: unknown) {
  if (typeof value !== "string") return;
  const rgb = parseColor(value);
  if (rgb) setColor(rgb);
}

// ---- Keep the model aware of the live selection (debounced) ----
let contextTimer: ReturnType<typeof setTimeout> | undefined;
let connected = false;

function scheduleContextUpdate() {
  if (!connected) return;
  clearTimeout(contextTimer);
  contextTimer = setTimeout(() => {
    const rgb = currentRgb();
    app.updateModelContext({
      content: [{
        type: "text",
        text: `Color picker current selection: ${rgbToHex(rgb)} (${formatRgb(rgb)}, ${formatHsl(rgbToHsl(rgb))}). Not yet confirmed by the user.`,
      }],
    }).catch(() => { /* host may not support it */ });
  }, 600);
}

// ---- Interactions ----
function pickFromPointer(e: PointerEvent) {
  const r = svEl.getBoundingClientRect();
  const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const v = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
  hsv = { h: hsv.h, s, v };
  render();
  scheduleContextUpdate();
}

svEl.addEventListener("pointerdown", (e) => {
  svEl.setPointerCapture(e.pointerId);
  pickFromPointer(e);
});
svEl.addEventListener("pointermove", (e) => {
  if (svEl.hasPointerCapture(e.pointerId)) pickFromPointer(e);
});
svEl.addEventListener("keydown", (e) => {
  const step = e.shiftKey ? 0.1 : 0.01;
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
  };
  const m = moves[e.key];
  if (!m) return;
  e.preventDefault();
  hsv = {
    h: hsv.h,
    s: Math.min(1, Math.max(0, hsv.s + m[0])),
    v: Math.min(1, Math.max(0, hsv.v + m[1])),
  };
  render();
  scheduleContextUpdate();
});

hueEl.addEventListener("input", () => {
  hsv = { ...hsv, h: Number(hueEl.value) };
  render();
  scheduleContextUpdate();
});

hexEl.addEventListener("input", () => {
  const rgb = parseColor(hexEl.value);
  hexEl.setAttribute("aria-invalid", rgb ? "false" : "true");
  if (rgb) setColor(rgb, { skipHexInput: true });
});
hexEl.addEventListener("blur", () => render());

for (const hex of PRESETS) {
  const b = document.createElement("button");
  b.type = "button";
  b.style.background = hex;
  b.title = hex;
  b.setAttribute("aria-label", hex);
  b.addEventListener("click", () => setColorFromString(hex));
  presetsEl.appendChild(b);
}

function flash(msg: string) {
  statusEl.textContent = msg;
  setTimeout(() => { if (statusEl.textContent === msg) statusEl.textContent = ""; }, 1800);
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Clipboard API is often blocked in sandboxed iframes — fall back.
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  flash(`Copied ${text}`);
}
$("copy-rgb").addEventListener("click", () => copy(rgbEl.textContent ?? ""));
$("copy-hsl").addEventListener("click", () => copy(hslEl.textContent ?? ""));

// EyeDropper API (Chromium) — only shown if available; may still be blocked by the host sandbox.
type EyeDropperCtor = new () => { open(): Promise<{ sRGBHex: string }> };
const EyeDropper = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
if (EyeDropper) {
  eyedropperBtn.hidden = false;
  eyedropperBtn.addEventListener("click", async () => {
    try {
      const { sRGBHex } = await new EyeDropper().open();
      setColorFromString(sRGBHex);
    } catch {
      flash("Eyedropper unavailable");
    }
  });
}

confirmBtn.addEventListener("click", async () => {
  const rgb = currentRgb();
  const hex = rgbToHex(rgb);
  const text = `I picked the color ${hex} — ${formatRgb(rgb)}, ${formatHsl(rgbToHsl(rgb))}.`;
  confirmBtn.disabled = true;
  try {
    const { isError } = await app.sendMessage(
      { role: "user", content: [{ type: "text", text }] },
      { signal: AbortSignal.timeout(10_000) },
    );
    flash(isError ? "Host rejected the message" : `Sent ${hex}`);
  } catch (e) {
    console.error(e);
    flash("Could not send");
  } finally {
    confirmBtn.disabled = false;
  }
});

// ---- Host integration ----
function handleHostContextChanged(ctx: McpUiHostContext) {
  if (ctx.theme) applyDocumentTheme(ctx.theme);
  if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
  if (ctx.styles?.css?.fonts) applyHostFonts(ctx.styles.css.fonts);
  if (ctx.safeAreaInsets) {
    const { top, right, bottom, left } = ctx.safeAreaInsets;
    mainEl.style.padding = `${top + 16}px ${right + 16}px ${bottom + 16}px ${left + 16}px`;
  }
}

function applyArgs(args: Record<string, unknown> | undefined) {
  if (!args) return;
  setColorFromString(args.initialColor);
  if (typeof args.prompt === "string" && args.prompt) {
    promptEl.textContent = args.prompt;
    promptEl.hidden = false;
  }
}

const app = new App({ name: "Color Picker", version: "1.0.0" });

// Register ALL handlers before connect()
app.ontoolinputpartial = (params) => applyArgs(params.arguments);
app.ontoolinput = (params) => applyArgs(params.arguments);
app.ontoolresult = (result) => {
  const sc = result.structuredContent as { hex?: string; prompt?: string } | undefined;
  applyArgs({ initialColor: sc?.hex, prompt: sc?.prompt });
};
app.ontoolcancelled = (params) => console.info("Tool call cancelled:", params.reason);
app.onhostcontextchanged = handleHostContextChanged;
app.onteardown = async () => {
  clearTimeout(contextTimer);
  return {};
};
app.onerror = console.error;

render();

app.connect().then(() => {
  connected = true;
  const ctx = app.getHostContext();
  if (ctx) handleHostContextChanged(ctx);
});
