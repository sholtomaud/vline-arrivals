import { BaseComponent } from '../../core/base-component.ts';
import { addRegionUrl, REGIONS } from '../../services/regions.ts';
import { icons } from '../icons.ts';
import template from './help-page.html?raw';
import style from './help-page.css?raw';

/** The buttons the steps point at, drawn as the browsers show them. */
const GLYPHS: Record<string, { svg: string; label: string }> = {
  share: { svg: icons.share, label: 'Share' },
  more: {
    svg: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>',
    label: 'three dots, upright',
  },
  dots: {
    svg: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>',
    label: 'three dots',
  },
  menu: {
    svg: '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    label: 'three lines',
  },
};

/** Which steps to open first: the phone you're on. */
export function platformOf(userAgent: string): 'ios' | 'android' | 'desktop' {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios';
  if (/Android/.test(userAgent)) return 'android';
  return 'desktop';
}

export class HelpPage extends BaseComponent {
  static tagName = 'help-page';

  constructor() {
    super(template, style);
  }

  init() {
    const back = this.querySelector('[data-back]') as HTMLAnchorElement;
    back.innerHTML = icons.back;
    back.append('Settings');
    // Where it works: the regions the app has, as they're added.
    (this.querySelector('[data-coverage]') as HTMLElement).replaceChildren(
      ...REGIONS.map((r) => {
        const li = document.createElement('li');
        const strong = document.createElement('strong');
        strong.textContent = r.name;
        li.append(strong, `: ${r.network}`);
        return li;
      })
    );
    (this.querySelector('[data-ask]') as HTMLAnchorElement).href =
      addRegionUrl();
    // This site's own address (it moves to its own domain one day).
    (this.querySelector('[data-site]') as HTMLElement).textContent = (
      location.host + document.baseURI.replace(location.origin, '')
    ).replace(/\/$/, '');
    for (const el of this.querySelectorAll<HTMLElement>('[data-glyph]')) {
      const g = GLYPHS[el.dataset.glyph ?? ''];
      if (!g) continue;
      el.innerHTML = g.svg;
      // Read out what the drawing shows.
      const sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = ` (${g.label})`;
      el.append(sr);
    }
    // iPads that say they're Macs: a touch screen means iPad.
    const ua =
      navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)
        ? 'iPad'
        : navigator.userAgent;
    const mine = platformOf(ua);
    for (const d of this.querySelectorAll<HTMLDetailsElement>(
      'details[data-platform]'
    ))
      d.open = d.dataset.platform === mine;
  }
}

if (!customElements.get(HelpPage.tagName)) {
  customElements.define(HelpPage.tagName, HelpPage);
}
