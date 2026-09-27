using AGUI.Abstractions;
using Microsoft.Agents.AI;
using Microsoft.Agents.AI.Hosting.AGUI.AspNetCore;
using Microsoft.Extensions.AI;
using OpenAI;
using OpenAI.Chat;

var builder = WebApplication.CreateBuilder(args);

// 1) AG-UI-Dienste registrieren + CORS, damit der Angular-Client (Port 4200) zugreifen darf
builder.Services.AddAGUIServer();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()));

// Workaround für 1.22.0-preview: ohne diese Zeile werden leere Felder als "null"
// serialisiert, was der AG-UI-Client im Browser als ungültiges Event ablehnt.
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.TypeInfoResolverChain.Insert(0, AGUIJsonUtilities.DefaultTypeInfoResolver));

var app = builder.Build();
app.UseCors();

// 2) Agent mit dem Microsoft Agent Framework erstellen
var apiKey = app.Configuration["OPENAI_API_KEY"]
    ?? throw new InvalidOperationException("Umgebungsvariable OPENAI_API_KEY fehlt.");

AIAgent agent = new OpenAIClient(apiKey)
    .GetChatClient("gpt-4o-mini")
    .AsAIAgent(
        name: "FlightAgent",
        instructions: """
            Du bist ein freundlicher Flug-Informationsassistent und antwortest auf Deutsch.
            Wenn nach einem Flug gefragt wird, rufe get_boarding_pass mit der Flugnummer auf.
            Die Bordkarte wird dem Nutzer automatisch grafisch angezeigt – fasse den
            Status danach nur in einem kurzen Satz zusammen.
            """,
        tools: [AIFunctionFactory.Create(FlightService.GetBoardingPass, name: "get_boarding_pass")]);

// 3) Agent als AG-UI-Endpunkt bereitstellen (HTTP POST, Antwort als Server-Sent Events)
app.MapAGUIServer("/", agent);

app.Run();
