import { Component, computed, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { AngularToolCall, ToolRenderer } from '@copilotkit/angular';

/** Entspricht dem C#-Record "BoardingPass" auf dem Server. */
interface BoardingPass {
  passenger: string;
  flightNumber: string;
  from: string;
  fromCity: string;
  to: string;
  toCity: string;
  departure: string;
  arrival: string;
  gate: string;
  seat: string;
  status: 'Pünktlich' | 'Boarding' | 'Verspätet' | 'Gestrichen';
  delayMinutes: number;
}

type Args = { flightNumber: string };

/**
 * Wird von CopilotKit für jeden Aufruf des Server-Tools "get_boarding_pass" gerendert.
 * toolCall() liefert Argumente, Status ("in-progress" | "executing" | "complete")
 * und – sobald fertig – das Tool-Ergebnis als JSON-String.
 */
@Component({
  selector: 'app-boarding-pass',
  imports: [DatePipe],
  template: `
    @if (toolCall().status !== 'complete') {
      <div class="loading">✈ Suche Flug {{ toolCall().args.flightNumber }} …</div>
    } @else if (pass(); as p) {
      <div class="pass" [class]="statusClass()">
        <div class="main">
          <div class="head">
            <span>AG-UI Airlines</span>
            <span>BOARDING PASS</span>
          </div>

          <div class="route">
            <div><b>{{ p.from }}</b><small>{{ p.fromCity }}</small></div>
            <div class="plane">&#x2708;&#xFE0E;</div>
            <div><b>{{ p.to }}</b><small>{{ p.toCity }}</small></div>
          </div>

          <div class="fields">
            <div><label>Passagier</label>{{ p.passenger }}</div>
            <div><label>Flug</label>{{ p.flightNumber }}</div>
            <div><label>Datum</label>{{ p.departure | date: 'dd.MM.yyyy' }}</div>
            <div>
              <label>Abflug</label>
              @if (p.delayMinutes > 0) {
                <s>{{ p.departure | date: 'HH:mm' }}</s> {{ newDeparture() | date: 'HH:mm' }}
              } @else {
                {{ p.departure | date: 'HH:mm' }}
              }
            </div>
            <div><label>Gate</label>{{ p.gate }}</div>
            <div><label>Sitz</label>{{ p.seat }}</div>
          </div>

          <div class="status">
            {{ p.status }}
            @if (p.delayMinutes > 0) { <span>+{{ p.delayMinutes }} Min.</span> }
          </div>
        </div>

        <div class="stub">
          <label>Flug</label><b>{{ p.flightNumber }}</b>
          <label>Sitz</label><b>{{ p.seat }}</b>
          <div class="barcode"></div>
        </div>
      </div>
    } @else {
      <div class="loading">Flug {{ toolCall().args.flightNumber }} nicht gefunden.</div>
    }
  `,
  styles: `
    :host { display: block; margin: 8px 0; }
    .loading { padding: 12px 16px; border-radius: 12px; background: #f1f4f9; color: #4a5a75; }

    .pass {
      --accent: #16a34a;
      display: flex; max-width: 560px; border-radius: 16px; overflow: hidden;
      background: white; box-shadow: 0 6px 20px rgba(11, 42, 91, .15); color: #0b2a5b;
    }
    .pass.boarding  { --accent: #2563eb; }
    .pass.delayed   { --accent: #ea580c; }
    .pass.cancelled { --accent: #dc2626; }

    .main { flex: 1; padding: 0 0 16px; }
    .head {
      display: flex; justify-content: space-between; padding: 10px 20px;
      background: #0b2a5b; color: white; font-weight: 600; letter-spacing: .08em; font-size: .8rem;
    }
    .route { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px 8px; }
    .route b { display: block; font-size: 2.2rem; line-height: 1; }
    .route small { color: #6b7a90; }
    .route > div:last-child { text-align: right; }
    .plane { font-size: 1.6rem; color: var(--accent); }

    .fields { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 16px; padding: 8px 20px; }
    label { display: block; font-size: .65rem; text-transform: uppercase; letter-spacing: .08em; color: #6b7a90; }
    s { color: #9aa6b8; }

    .status {
      margin: 12px 20px 0; padding: 8px 12px; border-radius: 8px; font-weight: 700;
      color: white; background: var(--accent);
    }
    .status span { float: right; }
    .cancelled .main { opacity: .85; }
    .cancelled .route b { text-decoration: line-through; }

    .stub {
      width: 120px; padding: 48px 16px 16px; border-left: 2px dashed #cfd8e6;
      background: #f7f9fc; display: flex; flex-direction: column; gap: 2px;
    }
    .stub b { font-size: 1.1rem; margin-bottom: 8px; }
    .barcode {
      margin-top: auto; height: 44px;
      background: repeating-linear-gradient(90deg, #0b2a5b 0 2px, transparent 2px 4px, #0b2a5b 4px 5px, transparent 5px 8px);
    }
  `,
})
export class BoardingPassComponent implements ToolRenderer<Args> {
  readonly toolCall = input.required<AngularToolCall<Args>>();

  /** Das Tool-Ergebnis (JSON vom Server) als Objekt – oder null, falls nicht gefunden. */
  protected readonly pass = computed<BoardingPass | null>(() => {
    const call = this.toolCall();
    return call.status === 'complete' ? JSON.parse(call.result || 'null') : null;
  });

  protected readonly newDeparture = computed(() => {
    const p = this.pass()!;
    return new Date(new Date(p.departure).getTime() + p.delayMinutes * 60_000);
  });

  protected readonly statusClass = computed(() => {
    switch (this.pass()?.status) {
      case 'Boarding': return 'boarding';
      case 'Verspätet': return 'delayed';
      case 'Gestrichen': return 'cancelled';
      default: return 'ontime';
    }
  });
}
