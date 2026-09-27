import { ApplicationConfig } from '@angular/core';
import { provideCopilotChatLabels, provideCopilotKit } from '@copilotkit/angular';
import { HttpAgent } from '@ag-ui/client';
import { z } from 'zod';
import { BoardingPassComponent } from './boarding-pass.component';

export const appConfig: ApplicationConfig = {
  providers: [
    provideCopilotKit({
      // 1) Der Agent: ein AG-UI-HttpAgent, der direkt mit dem .NET-Server spricht.
      //    (Für Produktion schaltet man üblicherweise die CopilotRuntime dazwischen.)
      selfManagedAgents: {
        default: new HttpAgent({ url: 'http://localhost:5000/' }),
      },

      // 2) Generative UI: Ruft der Agent das Server-Tool "get_boarding_pass" auf,
      //    rendert CopilotKit statt Text unsere Angular-Komponente.
      renderToolCalls: [
        {
          name: 'get_boarding_pass',
          args: z.object({ flightNumber: z.string() }),
          component: BoardingPassComponent,
        },
      ],

      // 3) Vorschläge für den Einstieg
      suggestionsConfig: [
        {
          suggestions: [
            { title: 'LH400 nach New York', message: 'Zeig mir meine Bordkarte für LH400.' },
            { title: 'LH1166 nach Lissabon', message: 'Wie ist der Status von LH 1166?' },
            { title: 'LH172 nach Berlin', message: 'Fliegt LH172 heute?' },
          ],
        },
      ],
      enableInspector: false,
    }),
    provideCopilotChatLabels({
      chatInputPlaceholder: 'Frag nach einem Flug, z. B. „Status von LH2010?“',
      welcomeMessageText: 'Willkommen! Nenne eine Flugnummer und ich zeige dir deine Bordkarte.',
    }),
  ],
};
