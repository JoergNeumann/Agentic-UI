# Fluginfo-Demo: AG-UI + Microsoft Agent Framework + CopilotKit (Angular)

Ein Chat, in dem man nach einem Flug fragt – und statt Text eine **grafische Bordkarte
mit aktuellem Flugstatus** bekommt.

```
┌──────────────────────────┐   AG-UI (HTTP POST + SSE)   ┌──────────────────────────────┐
│ Angular + CopilotKit     │ ──────────────────────────▶ │ ASP.NET Core                 │
│  <copilot-chat>          │ ◀────────────────────────── │  Microsoft Agent Framework   │
│  BoardingPassComponent   │   RUN_STARTED, TOOL_CALL_*, │  Tool: get_boarding_pass     │
│  (localhost:4200)        │   TEXT_MESSAGE_*, ...       │  (localhost:5000)            │
└──────────────────────────┘                             └──────────────────────────────┘
```

## Ablauf

1. Nutzer: *„Wie ist der Status von LH 1166?“* → CopilotKit schickt den Verlauf per AG-UI an den Server.
2. Das LLM ruft das **Server-Tool** `get_boarding_pass("LH1166")` auf (C#-Methode).
3. Der Server streamt die AG-UI-Events `TOOL_CALL_START / ARGS / END / RESULT` zum Browser.
4. CopilotKit sieht, dass für `get_boarding_pass` ein Renderer registriert ist, und zeigt
   die `BoardingPassComponent` – erst „Suche Flug …“, dann die Bordkarte mit dem Tool-Ergebnis.
5. Danach streamt das LLM noch einen kurzen Satz als `TEXT_MESSAGE_*`.

## Die wichtigen Dateien

| Datei | Inhalt |
|---|---|
| `server/Program.cs` | Agent erstellen (`AsAIAgent`) und per `MapAGUIServer` als AG-UI-Endpunkt veröffentlichen |
| `server/FlightService.cs` | Das Tool: liefert eine Bordkarte (simulierte Flugdaten) |
| `client/src/app/app.config.ts` | `provideCopilotKit`: AG-UI-`HttpAgent` + Renderer für `get_boarding_pass` |
| `client/src/app/boarding-pass.component.ts` | Die Bordkarte als Angular-Komponente |
| `client/src/app/app.ts` | Seite mit `<copilot-chat />` |

## Starten

Voraussetzungen: .NET 10 SDK, Node.js ≥ 22.22 bzw. ≥ 24.15, Umgebungsvariable `OPENAI_API_KEY`.

```bash
cd server
dotnet run
```

```bash
cd client
npm install
npm start
```

Dann http://localhost:4200 öffnen. Verfügbare Flüge: **LH400** (pünktlich), **LH2010** (Boarding),
**LH1166** (verspätet), **LH172** (gestrichen).

AG-UI-Endpunkt ohne Client testen:

```bash
curl -N -X POST http://localhost:5000/ -H "Content-Type: application/json" -d "{\"threadId\":\"t1\",\"runId\":\"r1\",\"messages\":[{\"id\":\"m1\",\"role\":\"user\",\"content\":\"Status LH400?\"}],\"tools\":[],\"context\":[],\"state\":{},\"forwardedProps\":{}}"
```

## Hinweise

- Der Client spricht der Einfachheit halber **direkt** mit dem AG-UI-Endpunkt (`selfManagedAgents`).
  In Produktion schaltet man die CopilotKit Runtime dazwischen (Auth, Secrets, mehrere Agents).
- `ConfigureHttpJsonOptions(...)` in `Program.cs` ist ein Workaround für das Preview-Paket
  `Microsoft.Agents.AI.Hosting.AGUI.AspNetCore 1.22.0-preview`, das sonst `null`-Felder sendet,
  die der AG-UI-Client ablehnt.
