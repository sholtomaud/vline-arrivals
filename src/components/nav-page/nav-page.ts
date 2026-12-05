import { BaseComponent } from '../../core/base-component.ts';
import {
  installStore,
  promptInstall,
  type InstallMode,
} from '../../services/install.ts';
import { currentRegion } from '../../services/region-setup.ts';
import { icons } from '../icons.ts';
import template from './nav-page.html?raw';
import style from './nav-page.css?raw';

const HINT_KEY = 'vline-arrivals:ios-hint-dismissed';

export class NavComponent extends BaseComponent {
  static tagName = 'app-nav';

  constructor() {
    super(template, style);
  }

  init() {
    (this.querySelector('[data-settings]') as HTMLElement).innerHTML =
      icons.settings;
    this.#brand();
    addEventListener('regionchange', () => this.#brand());
    this.delegate('click', '[data-install]', () => promptInstall());
    this.delegate('click', '[data-dismiss]', () => {
      try {
        localStorage.setItem(HINT_KEY, '1');
      } catch {
        /* ignore */
      }
      this.#show(installStore.getState().mode);
    });
  }

  #onChange = (event: Event) =>
    this.#show((event as CustomEvent<{ mode: InstallMode }>).detail.mode);

  #show(mode: InstallMode) {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem(HINT_KEY) === '1';
    } catch {
      /* ignore */
    }
    (this.querySelector('[data-install]') as HTMLElement).hidden =
      mode !== 'prompt';
    (this.querySelector('[data-ios-hint]') as HTMLElement).hidden =
      mode !== 'ios' || dismissed;
  }

  // The store outlives the nav: subscribe on every connect.
  /** V/Line's name only in Victoria. */
  #brand() {
    const name =
      currentRegion().id === 'vic' ? 'V/Line Arrivals' : 'Train Arrivals';
    (this.querySelector('[data-brand]') as HTMLElement).textContent = name;
    document.title = name;
  }

  connected() {
    installStore.addEventListener('change', this.#onChange);
    this.#show(installStore.getState().mode);
  }

  disconnectedCallback() {
    installStore.removeEventListener('change', this.#onChange);
  }
}

if (!customElements.get(NavComponent.tagName)) {
  customElements.define(NavComponent.tagName, NavComponent);
}
