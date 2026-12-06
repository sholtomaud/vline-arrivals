import { BaseComponent } from '../../core/base-component.ts';
import { currentZone } from '../../services/eta-service.ts';
import { icons } from '../icons.ts';
import template from './safety-page.html?raw';
import style from './safety-page.css?raw';
// The repository's own LICENSE file, so the two can't drift apart.
import licence from '../../../LICENSE?raw';

/** dist/safety.json, written when the site is published (scripts/safety-report.ts). */
interface SafetyReport {
  builtAt: string;
  commit: string | null;
  commitUrl: string | null;
  buildUrl: string | null;
  tests: Record<string, number>;
  sealedFiles: number;
  attestation: { at: string; verdict: string; sha256: string } | null;
  thirdPartyCodeInApp: number;
  contentSecurityPolicy: string | null;
}

const link = (href: string, text: string) => {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = text;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
};

export class SafetyPage extends BaseComponent {
  static tagName = 'safety-page';

  constructor() {
    super(template, style);
  }

  init() {
    const back = this.querySelector('[data-back]') as HTMLAnchorElement;
    back.innerHTML = icons.back;
    back.append('Settings');
    // Its paragraphs rejoined, so they wrap to the screen.
    (this.querySelector('[data-licence]') as HTMLElement).textContent = licence
      .trim()
      .replace(/([^\n])\n(?!\n)/g, '$1 ');
    void this.#report();
  }

  async #report() {
    const box = this.querySelector('[data-report]') as HTMLElement;
    let r: SafetyReport;
    try {
      const res = await fetch('safety.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(String(res.status));
      r = await res.json();
    } catch {
      const p = document.createElement('p');
      p.className = 'help';
      p.textContent =
        "The build report isn't available here (it's made when the site is published), or you're offline.";
      box.replaceChildren(p);
      return;
    }
    const when = new Date(r.builtAt).toLocaleString('en-AU', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: currentZone(),
    });
    const total = Object.values(r.tests).reduce((a, b) => a + b, 0);
    const items: (string | Node)[][] = [
      [
        `Built ${when}`,
        ...(r.commit && r.commitUrl
          ? [' from commit ', link(r.commitUrl, r.commit)]
          : []),
        ...(r.buildUrl ? [' (', link(r.buildUrl, 'build log'), ')'] : []),
        '.',
      ],
      [
        `${total} automated tests: ${r.tests.unit} unit, ${r.tests.endToEnd} in the browser, ${r.tests.screenshots} screenshot and ${r.tests.scraper} timetable converter tests.`,
      ],
      [
        `${r.sealedFiles} sealed files`,
        ...(r.attestation
          ? [
              `, last sealed ${new Date(r.attestation.at).toLocaleDateString('en-AU', { dateStyle: 'medium', timeZone: currentZone() })} (${r.attestation.verdict}; `,
              link(
                'https://github.com/sholtomaud/vline-arrivals/blob/main/PROOF_CHANGELOG.md',
                'the log'
              ),
              ').',
            ]
          : ['.']),
      ],
      [
        r.thirdPartyCodeInApp === 0
          ? 'No third-party code in the app.'
          : `${r.thirdPartyCodeInApp} third-party imports in the app.`,
      ],
    ];
    const list = document.createElement('ul');
    list.className = 'facts';
    for (const parts of items) {
      const li = document.createElement('li');
      li.append(...parts);
      list.append(li);
    }
    box.replaceChildren(list);
    if (r.contentSecurityPolicy) {
      const d = document.createElement('details');
      const s = document.createElement('summary');
      s.textContent = 'Content security policy';
      const code = document.createElement('code');
      code.textContent = r.contentSecurityPolicy;
      d.append(s, code);
      box.append(d);
    }
  }
}

if (!customElements.get(SafetyPage.tagName)) {
  customElements.define(SafetyPage.tagName, SafetyPage);
}
