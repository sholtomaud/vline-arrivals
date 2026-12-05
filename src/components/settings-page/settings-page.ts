import { BaseComponent } from '../../core/base-component.ts';
import { loadSettings, saveSettings } from '../../services/timetable-store.ts';
import {
  chooseContact,
  cleanTel,
  contactPicker,
} from '../../services/text-message.ts';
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
    form.alarmMinutes.value = String(s.alarmMinutes ?? 3);
    (this.querySelector('[data-pick-contact]') as HTMLElement).hidden =
      !contactPicker();
    this.#example();

    form.addEventListener('change', () => this.#save());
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
    saveSettings(next);
    (this.querySelector('[data-saved]') as HTMLElement).textContent = 'Saved.';
    this.#example();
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
