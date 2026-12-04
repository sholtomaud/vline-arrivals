import { BaseComponent } from '../../core/base-component.ts';
import {
  allStations,
  departingNow,
  formatTime,
  journeysAround,
  melbourneClock,
  upcoming,
  type Clock,
  type Estimate,
  type Journey,
  type Timetable,
} from '../../services/eta-service.ts';
import {
  loadSettings,
  loadSyncedAt,
  loadTimetables,
  loadTrip,
  recoverSettings,
  saveSettings,
  saveTrip,
  sync,
  type SavedTrip,
} from '../../services/timetable-store.ts';
import template from './home-page.html?raw';
import style from './home-page.css?raw';

const $ = <T extends Element>(root: ParentNode, sel: string) =>
  root.querySelector(sel) as T;

export class HomeComponent extends BaseComponent {
  static tagName = 'home-page';

  /** Set by the router: the URL's query string (?depart=1 from the home-screen shortcut). */
  query: Record<string, string> = {};

  #timetables: Timetable[] = [];
  #settings = loadSettings();
  #trip: SavedTrip | null = loadTrip();
  #timer?: number;

  constructor() {
    super(template, style);
  }

  async init() {
    const form = $<HTMLFormElement>(this, '[data-trip]');
    form.from.value = this.#settings.from;
    form.home.value = this.#settings.home;

    form.addEventListener('change', () => this.#saveForm());
    this.delegate('click', '[data-swap]', () => {
      [form.from.value, form.home.value] = [form.home.value, form.from.value];
      this.#saveForm();
    });
    this.delegate('click', '[data-depart]', () => this.#departNow());
    this.delegate('click', '[data-clear]', () => {
      this.#trip = null;
      saveTrip(null);
      this.#render();
    });
    this.delegate('click', '[data-pick]', (_e, el) => {
      if (!this.#trip) return;
      this.#trip = { ...this.#trip, dep: Number(el.dataset.pick) };
      saveTrip(this.#trip);
      this.#render();
    });

    const recovered = await recoverSettings();
    if (recovered) {
      this.#settings = recovered;
      form.from.value = recovered.from;
      form.home.value = recovered.home;
    }

    // Offline first: calculate from what is on the device straight away,
    // then bring the timetables up to date if the network allows.
    this.#timetables = await loadTimetables();
    this.#render();
    if (this.query.depart === '1') {
      history.replaceState(null, '', location.pathname);
      if (this.#timetables.length) this.#departNow();
    }
    const result = await sync();
    this.#timetables = result.timetables;
    if (this.query.depart === '1' && !this.#trip && this.#timetables.length)
      this.#departNow();
    this.#status(result);
    this.#render();
    this.#showOffline();
  }

  #onConnectivity = () => {
    this.#showOffline();
    if (navigator.onLine) {
      sync().then((r) => {
        this.#timetables = r.timetables;
        this.#status(r);
        this.#render();
      });
    }
  };

  async #showOffline() {
    const banner = $<HTMLElement>(this, '[data-offline]');
    if (navigator.onLine) {
      banner.hidden = true;
      return;
    }
    const at = await loadSyncedAt();
    const when = at
      ? new Date(at).toLocaleString('en-AU', {
          timeZone: 'Australia/Melbourne',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: 'numeric',
          minute: '2-digit',
        })
      : 'never';
    banner.textContent = this.#timetables.length
      ? `You're offline. Estimates use the ${this.#timetables.length} timetable${this.#timetables.length === 1 ? '' : 's'} saved on this device (last checked ${when}).`
      : "You're offline and no timetables are saved yet. Open the app once with a connection.";
    banner.hidden = false;
  }

  connected() {
    this.#timer = window.setInterval(() => this.#render(), 20_000);
    addEventListener('online', this.#onConnectivity);
    addEventListener('offline', this.#onConnectivity);
  }

  disconnectedCallback() {
    window.clearInterval(this.#timer);
    removeEventListener('online', this.#onConnectivity);
    removeEventListener('offline', this.#onConnectivity);
  }

  #saveForm() {
    const form = $<HTMLFormElement>(this, '[data-trip]');
    this.#settings = {
      from: form.from.value.trim(),
      home: form.home.value.trim(),
    };
    saveSettings(this.#settings);
    const saved = $<HTMLElement>(this, '[data-saved]');
    saved.textContent = `Saved: ${this.#settings.from} → ${this.#settings.home} is your default.`;
    this.#render();
  }

  #departNow() {
    const clock = melbourneClock(new Date());
    this.#trip = {
      ...this.#settings,
      date: clock.date,
      boardedAt: clock.minutes,
    };
    saveTrip(this.#trip);
    this.#render();
  }

  #journeys(from: string, home: string, clock: Clock) {
    return journeysAround(this.#timetables, from, home, clock);
  }

  #estimate(trip: SavedTrip, list: Journey[]): Estimate | null {
    if (trip.dep !== undefined) {
      const journey = list.find((j) => j.dep === trip.dep);
      if (journey) {
        const delay = Math.max(0, trip.boardedAt - journey.dep);
        return {
          journey,
          delay,
          eta: journey.arr + delay,
          boardedAt: trip.boardedAt,
        };
      }
    }
    return departingNow(list, trip.boardedAt);
  }

  #render() {
    const clock = melbourneClock(new Date());
    const { from, home } = this.#settings;

    const datalist = $<HTMLDataListElement>(this, '#stations');
    const names = allStations(this.#timetables.map((t) => t.entry));
    if (datalist.options.length !== names.length) {
      datalist.replaceChildren(
        ...names.map((n) =>
          Object.assign(document.createElement('option'), { value: n })
        )
      );
    }

    const list = this.#journeys(from, home, clock);
    this.#renderUpcoming(list, clock.minutes);
    $<HTMLButtonElement>(this, '[data-depart]').disabled = !list.length;

    const panel = $<HTMLElement>(this, '[data-result]');
    const t = this.#trip;
    // A trip from yesterday is kept until 6am (late trains run past midnight).
    const yesterday = t && t.date !== clock.date;
    if (
      t &&
      yesterday &&
      (clock.minutes > 6 * 60 || t.date < shiftDate(clock.date, -1))
    ) {
      this.#trip = null;
      saveTrip(null);
    }
    if (!this.#trip || !t) {
      panel.hidden = true;
      return;
    }
    const tripClock: Clock = yesterday
      ? { date: t.date, weekday: (clock.weekday + 6) % 7, minutes: t.boardedAt }
      : clock;
    const nowOnTripDay = clock.minutes + (yesterday ? 24 * 60 : 0);
    const tripList = this.#journeys(t.from, t.home, tripClock);
    const est = this.#estimate(t, tripList);
    panel.hidden = false;
    if (!est) {
      $(this, '[data-eta]').textContent = '--:--';
      $(this, '[data-eta-place]').textContent = '';
      $(this, '[data-countdown]').textContent = '';
      $(this, '[data-assumption]').textContent =
        `No service from ${t.from} to ${t.home} found in the last three hours or later today.`;
      $(this, '[data-alternatives]').replaceChildren();
      return;
    }
    const j = est.journey;
    $(this, '[data-eta]').textContent = formatTime(est.eta);
    $(this, '[data-eta-place]').textContent = `at ${t.home}`;
    const left = Math.round(est.eta - nowOnTripDay);
    $(this, '[data-countdown]').textContent =
      left > 0
        ? `About ${duration(left)} from now.`
        : left > -30
          ? 'You should be there by now.'
          : 'Arrived.';

    const boarded = formatTime(est.boardedAt);
    const sched = `the ${formatTime(j.dep)} ${j.mode.toLowerCase()} from ${t.from}`;
    const change = j.change
      ? ` It's not direct: change at ${j.change.station} (due ${formatTime(j.change.arr)}) to the ` +
        `${formatTime(j.change.dep)} ${j.change.mode.toLowerCase()}` +
        (est.delay > 0 ? `, which we've assumed waits for you.` : '.')
      : '';
    const temp = j.temporary
      ? ` Using the temporary timetable: ${j.source}.`
      : '';
    $(this, '[data-assumption]').textContent =
      (est.delay > 0
        ? `You pressed "departing now" at ${boarded}. The last scheduled service before then was ${sched}, ` +
          `so we've assumed that's your ${j.mode.toLowerCase()} and it's running ${duration(est.delay)} late. ` +
          `It's timetabled to reach ${t.home} at ${formatTime(j.arr)}; add the ${duration(est.delay)} delay and, ` +
          `all things being equal, you arrive at ${formatTime(est.eta)}.`
        : `You're on ${sched}, running on time. It's timetabled to reach ${t.home} at ${formatTime(j.arr)}.`) +
      change +
      temp;

    // Let the person correct the guess: the service before and after.
    const i = tripList.indexOf(j);
    const alts = [tripList[i - 1], tripList[i + 1]].filter(
      (a): a is Journey =>
        !!a && t.boardedAt - a.dep <= 180 && a.dep - t.boardedAt <= 30
    );
    $(this, '[data-alternatives]').replaceChildren(
      ...alts.map((a) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.dataset.pick = String(a.dep);
        b.textContent = `Actually on the ${formatTime(a.dep)}`;
        return b;
      })
    );
  }

  #renderUpcoming(list: Journey[], now: number) {
    const ol = $<HTMLOListElement>(this, '[data-upcoming]');
    const row = $<HTMLTemplateElement>(this, 'template[data-row]');
    const next = upcoming(list, now, 6);
    ol.replaceChildren(
      ...next.map((j) => {
        const li = row.content.firstElementChild!.cloneNode(
          true
        ) as HTMLElement;
        $(li, '.dep').textContent = formatTime(j.dep);
        $(li, '.arr').textContent = formatTime(j.arr);
        $(li, '.meta').textContent =
          `${duration(j.arr - j.dep)} · in ${duration(j.dep - now)}` +
          (j.change
            ? ` · change at ${j.change.station} (${j.change.mode.toLowerCase()})`
            : '') +
          (j.temporary ? ' · temporary timetable' : '');
        return li;
      })
    );
    const empty = $<HTMLElement>(this, '[data-empty]');
    empty.hidden = next.length > 0;
    empty.textContent = this.#timetables.length
      ? `No more services from ${this.#settings.from} to ${this.#settings.home} today.`
      : 'Timetables are still loading.';
  }

  #status(r: {
    timetables: Timetable[];
    downloaded: number;
    offline: boolean;
  }) {
    const temp = r.timetables.filter((t) => t.entry.temporary).length;
    $(this, '[data-status]').textContent = r.offline
      ? `Offline: using ${r.timetables.length} saved timetables.`
      : `${r.timetables.length} timetable${r.timetables.length === 1 ? '' : 's'} on this device` +
        (r.downloaded ? `, ${r.downloaded} just updated` : ', all up to date') +
        (temp ? ` (${temp} temporary).` : '.');
  }
}

function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function duration(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim();
}

if (!customElements.get(HomeComponent.tagName)) {
  customElements.define(HomeComponent.tagName, HomeComponent);
}
