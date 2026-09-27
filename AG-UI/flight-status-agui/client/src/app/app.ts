import { Component } from '@angular/core';
import { CopilotChat } from '@copilotkit/angular';

@Component({
  selector: 'app-root',
  imports: [CopilotChat],
  template: `
    <header>✈ Fluginformation <small>AG-UI · Microsoft Agent Framework · CopilotKit</small></header>
    <main>
      <copilot-chat />
    </main>
  `,
  styles: `
    :host { display: flex; flex-direction: column; height: 100vh; }
    header {
      padding: 14px 24px; background: #0b2a5b; color: white;
      font-size: 1.25rem; font-weight: 600;
    }
    header small { margin-left: 12px; font-weight: 400; opacity: .7; font-size: .8rem; }
    main { flex: 1; min-height: 0; max-width: 820px; width: 100%; margin: 0 auto; }
  `,
})
export class App {}
