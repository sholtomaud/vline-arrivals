import { BaseComponent } from '../../core/base-component.ts';
import {
  installStore,
  promptInstall,
  type InstallMode,
} from '../../services/install.ts';
import { Router } from '../../core/router/router.ts';
import { currentRegion, moveToRegion } from '../../services/region-setup.ts';
import { REGIONS, regionLabel, regionOptions } from '../../services/regions.ts';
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
    this.#setupMenu();
    // The region, to switch in one tap (also in Settings).
    const select = this.querySelector(
      '[data-region-select]'
    ) as HTMLSelectElement;
    select.replaceChildren(...regionOptions(REGIONS, regionLabel));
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

  /** The slide-out menu: a modal dialog, so focus stays in it and Escape closes it. */
  #setupMenu() {
    const button = this.querySelector('[data-menu]') as HTMLButtonElement;
    const drawer = this.querySelector('[data-drawer]') as HTMLDialogElement;
    const close = () => drawer.close();
    button.addEventListener('click', () => {
      drawer.showModal();
      button.setAttribute('aria-expanded', 'true');
    });
    drawer.addEventListener('close', () => {
      button.setAttribute('aria-expanded', 'false');
      button.focus();
    });
    (this.querySelector('[data-close]') as HTMLElement).addEventListener(
      'click',
      close
    );
    // A tap outside the panel (on the backdrop) closes it too.
    drawer.addEventListener('click', (e) => {
      if (e.target === drawer) close();
    });
    // Following a link: the router shows the page; the menu goes away.
    for (const a of drawer.querySelectorAll('a'))
      a.addEventListener('click', close);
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
