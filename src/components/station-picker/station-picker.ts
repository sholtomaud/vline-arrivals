import { BaseComponent } from '../../core/base-component.ts';
import {
  matchStations,
  norm,
  type StationOption,
} from '../../services/eta-service.ts';
import template from './station-picker.html?raw';
import style from './station-picker.css?raw';

let instances = 0;

/**
 * A station type-ahead: an ARIA 1.2 combobox with a listbox of stations
 * grouped by network. Typing filters; arrow keys move; Enter or a tap picks;
 * Escape closes. Only a listed station can be chosen: anything else reverts
 * to the last choice. Fires a bubbling `change` event when the value changes.
 *
 *   <station-picker data-label="From" data-name="from"></station-picker>
 */
export class StationPicker extends BaseComponent {
  static tagName = 'station-picker';

  #options: StationOption[] = [];
  #value = '';
  #shown: StationOption[] = [];
  #active = -1;
  #id = `station-picker-${++instances}`;

  constructor() {
    super(template, style);
  }

  get #input() {
    return this.querySelector('[data-input]') as HTMLInputElement;
  }

  set options(options: StationOption[]) {
    const same =
      options.length === this.#options.length &&
      options.every((o, i) => o.name === this.#options[i]?.name);
    this.#options = options;
    // Stations can arrive while someone is already typing: refresh the open list.
    const pop = this.querySelector('[data-pop]') as HTMLElement | null;
    if (!same && pop && !pop.hidden)
      this.#open(this.#input.value === this.#value ? '' : this.#input.value);
  }

  get value() {
    return this.#value;
  }

  set value(value: string) {
    this.#value = value;
    if (this.#input) this.#input.value = value;
  }

  init() {
    const input = this.#input;
    const label = this.querySelector('[data-label]') as HTMLLabelElement;
    const list = this.querySelector('[data-list]') as HTMLElement;
    input.id = `${this.#id}-input`;
    input.name = this.dataset.name ?? '';
    input.value = this.#value;
    label.htmlFor = input.id;
    label.textContent = this.dataset.label ?? '';
    list.id = `${this.#id}-list`;
    list.setAttribute('aria-label', `${this.dataset.label ?? ''} stations`);
    input.setAttribute('aria-controls', list.id);

    input.addEventListener('focus', () => {
      input.select();
      this.#open('');
    });
    input.addEventListener('input', () => this.#open(input.value));
    input.addEventListener('keydown', (e) => this.#key(e));
    input.addEventListener('blur', () => {
      // A tap on an option fires pointerdown first, so this only reverts typing.
      window.setTimeout(() => this.#commitTyped(), 0);
    });
    list.addEventListener('pointerdown', (e) => {
      const option = (e.target as Element).closest(
        '[role="option"]'
      ) as HTMLElement | null;
      if (!option) return;
      e.preventDefault();
      this.#choose(this.#shown[Number(option.dataset.index)]);
    });
  }

  #open(text: string) {
    this.#shown = matchStations(this.#options, text).slice(0, 80);
    this.#active = text.trim() && this.#shown.length ? 0 : -1;
    this.#render(text);
    (this.querySelector('[data-pop]') as HTMLElement).hidden = false;
    this.#input.setAttribute('aria-expanded', 'true');
  }

  #close() {
    (this.querySelector('[data-pop]') as HTMLElement).hidden = true;
    this.#input.setAttribute('aria-expanded', 'false');
    this.#input.removeAttribute('aria-activedescendant');
  }

  #render(text: string) {
    const list = this.querySelector('[data-list]') as HTMLElement;
    const q = text.trim().toLowerCase();
    const groups = new Map<string, number[]>();
    this.#shown.forEach((o, i) => {
      if (!groups.has(o.group)) groups.set(o.group, []);
      groups.get(o.group)!.push(i);
    });
    const nodes: HTMLElement[] = [];
    let g = 0;
    for (const [group, indexes] of groups) {
      const wrap = document.createElement('div');
      wrap.setAttribute('role', 'group');
      const heading = document.createElement('p');
      heading.className = 'picker-group-label';
      heading.id = `${this.#id}-g${g++}`;
      heading.textContent = group;
      wrap.setAttribute('aria-labelledby', heading.id);
      wrap.append(heading);
      for (const i of indexes) {
        const o = this.#shown[i];
        const li = document.createElement('div');
        li.setAttribute('role', 'option');
        li.id = `${this.#id}-o${i}`;
        li.dataset.index = String(i);
        li.setAttribute('aria-selected', String(i === this.#active));
        const at = q ? o.name.toLowerCase().indexOf(q) : -1;
        if (at >= 0) {
          const mark = document.createElement('mark');
          mark.textContent = o.name.slice(at, at + q.length);
          li.append(o.name.slice(0, at), mark, o.name.slice(at + q.length));
        } else {
          li.textContent = o.name;
        }
        wrap.append(li);
      }
      nodes.push(wrap);
    }
    list.replaceChildren(...nodes);
    (this.querySelector('[data-empty]') as HTMLElement).hidden =
      this.#shown.length > 0;
    this.#showActive();
  }

  #showActive() {
    const input = this.#input;
    this.querySelectorAll('[role="option"]').forEach((el) =>
      el.setAttribute(
        'aria-selected',
        String(Number((el as HTMLElement).dataset.index) === this.#active)
      )
    );
    if (this.#active < 0) {
      input.removeAttribute('aria-activedescendant');
      return;
    }
    const id = `${this.#id}-o${this.#active}`;
    input.setAttribute('aria-activedescendant', id);
    document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
  }

  #key(e: KeyboardEvent) {
    const open = !(this.querySelector('[data-pop]') as HTMLElement).hidden;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) this.#open(this.#input.value);
      const n = this.#shown.length;
      if (!n) return;
      this.#active =
        e.key === 'ArrowDown'
          ? (this.#active + 1) % n
          : (this.#active - 1 + n) % n;
      this.#showActive();
    } else if (e.key === 'Enter') {
      if (open && this.#active >= 0) {
        e.preventDefault();
        this.#choose(this.#shown[this.#active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        this.#input.value = this.#value;
        this.#close();
      }
    }
  }

  #choose(option: StationOption | undefined) {
    if (!option) return;
    this.#close();
    const changed = norm(option.name) !== norm(this.#value);
    this.value = option.name;
    if (changed) this.dispatchEvent(new Event('change', { bubbles: true }));
  }

  #commitTyped() {
    if (this.contains(document.activeElement)) return;
    this.#close();
    const typed = this.#input.value.trim();
    const exact = this.#options.find((o) => norm(o.name) === norm(typed));
    if (exact) this.#choose(exact);
    else this.#input.value = this.#value;
  }
}

if (!customElements.get(StationPicker.tagName)) {
  customElements.define(StationPicker.tagName, StationPicker);
}
