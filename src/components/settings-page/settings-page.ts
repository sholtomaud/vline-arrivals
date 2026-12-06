import { BaseComponent } from '../../core/base-component.ts';
import {
  loadCatalogue,
  loadSettings,
  saveSettings,
} from '../../services/timetable-store.ts';
import {
  chooseContact,
  cleanTel,
  contactPicker,
} from '../../services/text-message.ts';
import {
  favourites,
  removeFavourite,
  setDefault,
} from '../../services/favourites.ts';
import { moveToRegion, currentRegion } from '../../services/region-setup.ts';
import {
  addRegionUrl,
  REGIONS,
  regionAt,
  regionOptions,
} from '../../services/regions.ts';
import { packMode, setPackMode } from '../../services/pack-choices.ts';
import { icons } from '../icons.ts';
import template from './settings-page.html?raw';
import style from './settings-page.css?raw';

export class SettingsPage extends BaseComponent {
  static tagName = 'settings-page';

  constructor() {
    super(template, style);
  }

  init() {
    const back = this.querySelector('[data-back]') as HTMLAnchorElement;
    back.innerHTML = icons.back;
    back.append('Back');
    const form = this.querySelector('[data-form]') as HTMLFormElement;
    const s = loadSettings();
    form.contactName.value = s.contactName ?? '';
    form.contactTel.value = s.contactTel ?? '';
    form.firstName.value = s.name ?? '';
    form.includeLink.checked = !!s.includeLink;
    (
      form.querySelector(
        `input[name="message"][value="${s.message ?? 'eta'}"]`
      ) as HTMLInputElement
    ).checked = true;
    form.alarm.checked = s.alarm !== false;
    this.#setupRegion(form);
    this.#exampleHome();
    this.#renderPacks();
    form.alarmMinutes.value = String(s.alarmMinutes ?? 3);
    (this.querySelector('[data-pick-contact]') as HTMLElement).hidden =
      !contactPicker();
    this.#example();
    this.#renderFavourites();

    form.addEventListener('change', () => this.#save());
    this.delegate('click', '[data-fav-remove]', (_e, el) => {
      const current = loadSettings();
      const list = removeFavourite(current.favourites, Number(el.dataset.i));
      saveSettings({ ...current, favourites: list });
      this.#renderFavourites();
      (this.querySelector('[data-saved]') as HTMLElement).textContent =
        'Removed.';
      (
        this.querySelector('input[name="opening"]:checked') as HTMLElement
      )?.focus();
    });
    form.addEventListener('input', () => this.#example());
    this.delegate('click', '[data-pick-contact]', async () => {
      try {
        const picked = await chooseContact();
        if (!picked) return;
        form.contactName.value = picked.name;
        form.contactTel.value = picked.tel;
        this.#save();
      } catch {
        /* closed the picker */
      }
    });
  }

  #save() {
    const form = this.querySelector('[data-form]') as HTMLFormElement;
    const tel = form.contactTel.value.trim().slice(0, 20);
    const telOk = !tel || cleanTel(tel) !== null;
    form.contactTel.setAttribute('aria-invalid', String(!telOk));
    (this.querySelector('[data-tel-error]') as HTMLElement).hidden = telOk;
    const name = form.firstName.value.trim().slice(0, 30);
    const contactName = form.contactName.value.trim().slice(0, 30);
    const current = loadSettings();
    const next = {
      from: current.from,
      home: current.home,
      ...(name ? { name } : {}),
      ...(contactName ? { contactName } : {}),
      ...(tel && telOk ? { contactTel: tel } : {}),
      ...(form.includeLink.checked ? { includeLink: true } : {}),
      ...(this.#style() === 'pickup' ? { message: 'pickup' as const } : {}),
      ...(form.alarm.checked ? {} : { alarm: false }),
      ...(form.alarmMinutes.value !== '3'
        ? { alarmMinutes: Number(form.alarmMinutes.value) }
        : {}),
    };
    const opening = (
      this.querySelector('input[name="opening"]:checked') as HTMLInputElement
    )?.value;
    const list = setDefault(
      current.favourites,
      opening && opening !== 'usual' ? Number(opening) : null
    );
    saveSettings({
      ...next,
      ...(list.length ? { favourites: list } : {}),
      ...(current.metro ? { metro: current.metro } : {}),
      ...(current.region ? { region: current.region } : {}),
      ...(current.trips ? { trips: current.trips } : {}),
      ...(current.metroStations
        ? { metroStations: current.metroStations }
        : {}),
      ...(current.packModes ? { packModes: current.packModes } : {}),
      ...(current.packStations ? { packStations: current.packStations } : {}),
    });
    (this.querySelector('[data-saved]') as HTMLElement).textContent = 'Saved.';
    this.#example();
  }

  #setupRegion(form: HTMLFormElement) {
    const select = form.region as HTMLSelectElement;
    select.replaceChildren(
      ...regionOptions(REGIONS, (r) => `${r.name} (${r.network})`)
    );
    select.value = currentRegion().id;
    (this.querySelector('[data-add-region]') as HTMLAnchorElement).href =
      addRegionUrl();
    const status = this.querySelector('[data-locate-status]') as HTMLElement;
    this.#renderPacks();
    const move = (id: string, how: string) => {
      const region = moveToRegion(id);
      select.value = region.id;
      this.#renderPacks();
      status.textContent = `${how}${region.name}.`;
      this.#exampleHome();
    };
    // Saved on its own, so other settings never change it.
    select.addEventListener('change', (e) => {
      e.stopPropagation();
      move(select.value, 'Now showing ');
    });
    const locate = this.querySelector('[data-locate]') as HTMLButtonElement;
    locate.hidden = !('geolocation' in navigator);
    locate.addEventListener('click', () => {
      status.textContent = 'Finding where you are…';
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const region = regionAt(REGIONS, coords.latitude, coords.longitude);
          if (region) move(region.id, "You're in ");
          else
            status.textContent =
              'No region covers where you are yet. Ask for it below.';
        },
        () => {
          status.textContent =
            "Couldn't get your location. Choose your region from the list.";
        },
        { maximumAge: 0, timeout: 15_000 }
      );
    });
  }

  /**
   * Networks: for each of the region's optional packs (Metro trains, trams,
   * ferries, …), just the lines your trips use, all of it (with its size),
   * or off. Hidden where the region has none.
   */
  #renderPacks() {
    const info = currentRegion().packs ?? {};
    const section = this.querySelector('[data-networks]') as HTMLElement;
    section.hidden = Object.keys(info).length === 0;
    const settings = loadSettings();
    const groups = Object.entries(info).map(([pack, p]) => {
      const set = document.createElement('fieldset');
      set.className = 'choice';
      const helpId = `pack-help-${pack}`;
      set.setAttribute('aria-describedby', helpId);
      const legend = document.createElement('legend');
      legend.textContent = p.title;
      const help = document.createElement('p');
      help.className = 'help';
      help.id = helpId;
      help.textContent = `For trips that start or end on ${p.plural}. A ${p.noun} line is added when you pick one of its stops.`;
      if (p.ownList) {
        // Their stops aren't in the list every phone gets: say what turning them on costs.
        const list = document.createElement('span');
        list.dataset.listSize = pack;
        help.append(list);
      }
      set.append(legend, help);
      const mode = packMode(settings, pack, p);
      const choices = [
        ['lines', 'Only the lines my trips use'],
        ['all', 'All lines'],
        ['off', 'Off'],
      ] as const;
      for (const [value, text] of choices.filter(
        ([v]) => v !== 'all' || p.all !== false
      )) {
        const label = document.createElement('label');
        label.className = 'check';
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `pack-${pack}`;
        input.value = value;
        input.checked = mode === value;
        // Saved on its own, so other settings never change it.
        input.addEventListener('change', (e) => {
          e.stopPropagation();
          saveSettings(setPackMode(loadSettings(), pack, value));
          (this.querySelector('[data-saved]') as HTMLElement).textContent =
            'Saved.';
        });
        const span = document.createElement('span');
        span.textContent = text;
        if (value === 'all') {
          const size = document.createElement('span');
          size.dataset.packSize = pack;
          span.append(size);
        }
        label.append(input, span);
        set.append(label);
      }
      return set;
    });
    (this.querySelector('[data-pack-list]') as HTMLElement).replaceChildren(
      ...groups
    );
    // How much "All lines" downloads, from the last sync.
    void loadCatalogue().then(({ packs }) => {
      for (const el of this.querySelectorAll<HTMLElement>('[data-pack-size]')) {
        const bytes = packs[el.dataset.packSize ?? '']?.bytes;
        el.textContent = bytes ? ` (about ${(bytes / 1e6).toFixed(1)} MB)` : '';
      }
      for (const el of this.querySelectorAll<HTMLElement>('[data-list-size]')) {
        const bytes = packs[el.dataset.listSize ?? '']?.catalogueBytes;
        el.textContent = bytes
          ? ` Turning them on downloads the list of stops (about ${(bytes / 1e6).toFixed(1)} MB).`
          : '';
      }
    });
  }

  /** The examples name your own station (or the region's usual one). */
  #exampleHome() {
    const home =
      loadSettings().home || currentRegion().trip?.to || 'your station';
    for (const el of this.querySelectorAll('[data-example-home]'))
      el.textContent = home;
  }

  #renderFavourites() {
    const list = favourites(loadSettings().favourites);
    (this.querySelector('[data-fav-choice]') as HTMLElement).hidden =
      list.length === 0;
    const rows = list.map((f, i) => {
      const row = document.createElement('div');
      row.className = 'fav-row';
      const label = document.createElement('label');
      label.className = 'check';
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'opening';
      radio.value = String(i);
      radio.checked = !!f.default;
      const text = document.createElement('span');
      text.textContent = `${f.from} to ${f.to}`;
      label.append(radio, text);
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'button button--quiet';
      remove.dataset.favRemove = '';
      remove.dataset.i = String(i);
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove ${f.from} to ${f.to}`);
      row.append(label, remove);
      return row;
    });
    (this.querySelector('[data-fav-rows]') as HTMLElement).replaceChildren(
      ...rows
    );
    (
      this.querySelector(
        'input[name="opening"][value="usual"]'
      ) as HTMLInputElement
    ).checked = !list.some((f) => f.default);
  }

  #style(): 'eta' | 'pickup' {
    const picked = this.querySelector(
      'input[name="message"]:checked'
    ) as HTMLInputElement | null;
    return picked?.value === 'pickup' ? 'pickup' : 'eta';
  }

  #example() {
    const form = this.querySelector('[data-form]') as HTMLFormElement;
    const home = loadSettings().home;
    (this.querySelector('[data-example]') as HTMLElement).textContent =
      (this.#style() === 'pickup'
        ? `${form.contactName.value.trim() ? `Hi ${form.contactName.value.trim()}` : 'Hi'}, please pick me up at ${home} station at 19:22 🚆`
        : `Leaving now 🚆 ETA ${home} 19:22`) +
      (form.includeLink.checked ? '\nhttps://…/vline-arrivals/?trip=1…' : '');
  }
}

if (!customElements.get(SettingsPage.tagName)) {
  customElements.define(SettingsPage.tagName, SettingsPage);
}
