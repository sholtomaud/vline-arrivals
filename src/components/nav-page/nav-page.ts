import { BaseComponent } from '../../core/base-component.ts';
import {
  installStore,
  promptInstall,
  type InstallMode,
} from '../../services/install.ts';
import { Router } from '../../core/router/router.ts';
import { currentRegion, moveToRegion } from '../../services/region-setup.ts';
import { REGIONS } from '../../services/regions.ts';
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
    (this.querySelector('[data-settings-icon]') as HTMLElement).innerHTML =
      icons.settings;
    // The region, to switch in one tap (also in Settings).
    const select = this.querySelector(
      '[data-region-select]'
    ) as HTMLSelectElement;
    select.replaceChildren(...REGIONS.map((r) => new Option(r.short, r.id)));
    select.value = currentRegion().id;
    select.addEventListener('change', () => {
      moveToRegion(select.value);
      // The page again, in the new region (no reload).
      const router = Router.instance;
      if (router) void router.navigate(router.currentPath || '/');
    });
    addEventListener('regionchange', () => {
      select.value = currentRegion().id;
    });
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
