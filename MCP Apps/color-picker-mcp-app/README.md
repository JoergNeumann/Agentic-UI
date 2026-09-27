# Color Picker — MCP App

An MCP server with one tool, `pick-color`, that renders an interactive color picker inside MCP Apps–capable hosts (Claude Desktop, claude.ai, …).

**Tool input** (both optional)
- `initialColor` – `#rgb`, `#rrggbb`, `rgb(r,g,b)` or `hsl(h,s%,l%)`
- `prompt` – short instruction shown above the picker

**UI**: saturation/brightness square, hue slider, HEX input, click-to-copy RGB/HSL, 20 presets, eyedropper (where the browser allows it), keyboard support (arrows, Shift = bigger steps).
While the user drags, the current selection is pushed to the model via `updateModelContext`; **Use this color** sends it to the chat as a user message.
Hosts without UI support get a text fallback plus `structuredContent` `{ hex, rgb, hsl }`.

## Build & run

```bash
npm install
npm run build
npm run serve          # Streamable HTTP on http://localhost:3001/mcp  (PORT to change)
npm run serve:stdio    # stdio
npm run dev            # watch mode (Vite + tsx)

## Claude Desktop (stdio)

`claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "color-picker": {
      "command": "node",
      "args": ["C:\\path\\to\\color-picker-mcp-app\\dist\\main.js", "--stdio"]
    }
  }
}
```

Then ask e.g. *"Let me pick an accent color, start from #ff8800."*

## Testing with basic-host

```bash
git clone --depth 1 https://github.com/modelcontextprotocol/ext-apps.git
cd ext-apps/examples/basic-host && npm install
SERVERS='["http://localhost:3001/mcp"]' npm run start   # open http://localhost:8080
```

## Layout

| File | Purpose |
|---|---|
| `server.ts` | Registers the `pick-color` tool and the `ui://color-picker/mcp-app.html` resource |
| `main.ts` | HTTP / stdio entry point |
| `mcp-app.html`, `src/mcp-app.ts`, `src/mcp-app.css` | The UI (bundled into one HTML file by `vite-plugin-singlefile`) |
| `src/color.ts` | Color parsing/conversion shared by server and UI |
