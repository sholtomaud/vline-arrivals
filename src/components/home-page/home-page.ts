import { BaseComponent } from '../../core/base-component.ts';
import {
  changesInBrief,
  changesOf,
  norm,
  departingNow,
  formatTime,
  journeysAround,
  melbourneClock,
  modeName,
  stationGroups,
  upcoming,
  type Clock,
  type Estimate,
  type IndexEntry,
  type Journey,
  type Timetable,
} from '../../services/eta-service.ts';
import {
  loadHistory,
  loadSettings,
  loadShared,
  loadSyncedAt,
  loadCatalogue,
  loadTimetables,
  loadTrip,
  recoverSettings,
  saveHistory,
  saveSettings,
  saveShared,
  saveTrip,
  sync,
  type SavedTrip,
} from '../../services/timetable-store.ts';
import {
  readTrip,
  shareText,
  toShared,
  tripUrl,
  type SharedTrip,
} from '../../services/share-service.ts';
import {
  plannedMessage,
  smsHref,
  textMessage,
} from '../../services/text-message.ts';
import { follow, type Live } from '../../services/tracker.ts';
import {
  groupWarnings,
  remember,
  usualDirection,
  usualService,
  worksAheadGently,
  type TripRecord,
} from '../../services/commute.ts';
import {
  defaultFavourite,
  favourites,
  isFavourite,
  MAX_FAVOURITES,
  toggleFavourite,
} from '../../services/favourites.ts';
import { needs, want } from '../../services/pack-choices.ts';
import {
  currentRegion,
  moveToRegion,
  noteForNextScreen,
  regionChosen,
  takeNote,
} from '../../services/region-setup.ts';
import {
  addRegionUrl,
  byCountry,
  REGIONS,
  regionAt,
} from '../../services/regions.ts';
import { Router } from '../../core/router/router.ts';
import { journeyRows, type StopRow } from '../../services/journey-rows.ts';
import { railImage, styleOf } from '../../services/mode-style.ts';
import { locationRefused } from '../../services/location-help.ts';
import {
  HERE,
  REACH_M,
  journeysFromHere,
  stopsNear,
  type Position,
} from '../../services/from-here.ts';
import { icons, modeIcon } from '../icons.ts';
import { StationPicker } from '../station-picker/station-picker.ts';
import template from './home-page.html?raw';
import style from './home-page.css?raw';

const $ = <T extends Element>(root: ParentNode, sel: string) =>
  root.querySelector(sel) as T;

/** How long ago a departure can be and still be offered ("I'm on the 15:25"). */
const RECENT = 60;

export class HomeComponent extends BaseComponent {
  static tagName = 'home-page';

  /** Set by the router: the URL's query string (?depart=1 from the home-screen shortcut, ?trip=1 shared links). */
  query: Record<string, string> = {};

  #timetables: Timetable[] = [];
  /** Every published timetable, downloaded or not: the station pickers offer them all. */
  #entries: IndexEntry[] = [];
  #settings = loadSettings();
  #trip: SavedTrip | null = loadTrip();
  #shared: SharedTrip | null = loadShared();
  /** A departure tapped in the list (minutes on today's service day), for planning or "I'm on it". */
  #selected: number | null = null;
  /** Your current estimate, for sending it. */
  #current: { trip: SavedTrip; est: Estimate } | null = null;
  /** Before a trip: the service the share button sends (on the board, or tapped). */
  #preview: Journey | null = null;
  /** The timetable's earlier services are shown. */
  #earlierOpen = false;
  #timer?: number;
  /** Ticks the countdown every second. */
  #ticker?: number;
  /** When the board's arrival is (ms since 1970), for the countdown; null: none shown. */
  #arriveAt: number | null = null;
  /** When the last GPS position came in (ms), for "Updated 16:45:12". */
  #fixAt: number | null = null;

  // Following by GPS (only while the app is open: no background location on the web).
  #watch: number | null = null;
  #wakeLock: { release(): Promise<void> } | null = null;
  #live: (Live & { dep: number }) | null = null;
  #gpsNote = '';
  /** Legs of the journey line opened by you, for the trip shown (#openTrip). */
  #openLegs = new Set<string>();
  /** Planning from your location: the last fix, and how finding it went. */
  #here: { at: Position; time: number } | null = null;
  #hereState: 'idle' | 'finding' | 'refused' | 'failed' = 'idle';
  #openTrip = '';
  #alarmFired = false;
  #arrivedShown = false;
  #audio: AudioContext | null = null;

  // Your commute, learned on this phone.
  #history: TripRecord[] = loadHistory();
  #usualDep: number | null = null;
  #worksFor = '';
  /** The trip the earlier-services fold was last reset for. */
  #earlierFor = '';
  /** The board is asking "On your usual 17:38?". */
  #prompting = false;

  constructor() {
    super(template, style);
  }

  get #from() {
    return $<StationPicker>(this, 'station-picker[data-name="from"]');
  }
  get #home() {
    return $<StationPicker>(this, 'station-picker[data-name="home"]');
  }

  async init() {
    $(this, '[data-swap]').innerHTML = icons.swap;
    $(this, '[data-share]').innerHTML = icons.share;
    this.#welcome();
    // Who the timetables come from, as the region's publisher asks.
    const region = currentRegion();
    if (region.id !== 'vic') {
      const credit = $<HTMLElement>(this, '[data-credit]');
      credit.textContent = `${region.name} (${region.network}). Timetables: ${region.credit}, checked weekly and kept on this phone for offline use. Estimates assume your service keeps its delay.`;
      credit.hidden = false;
      $<HTMLElement>(this, '[data-credit-vic]').hidden = true;
    }
    $(this, '[data-fav-save]').insertAdjacentHTML('afterbegin', icons.star);
    this.#from.value = this.#settings.from;
    this.#home.value = this.#settings.home;

    const incoming = readTrip(this.query);
    if (incoming) {
      this.#shared = incoming;
      saveShared(incoming);
      history.replaceState(null, '', location.pathname);
    }

    this.addEventListener('change', (e) => {
      if (e.target instanceof StationPicker) this.#saveStations();
    });
    this.delegate('click', '[data-swap]', () => {
      [this.#from.value, this.#home.value] = [
        this.#home.value,
        this.#from.value,
      ];
      this.#saveStations();
    });
    this.delegate('click', '[data-depart]', () => this.#startTrip());
    this.delegate('click', '[data-here-plan]', (_e, el) => {
      this.#from.value = el.dataset.station ?? '';
      this.#saveStations();
    });
    this.delegate('click', '[data-fav]', (_e, el) => {
      this.#from.value = el.dataset.from ?? '';
      this.#home.value = el.dataset.to ?? '';
      this.#saveStations();
    });
    this.delegate('click', '[data-fav-save]', () => this.#toggleFavourite());
    this.delegate('click', '[data-earlier]', () => {
      this.#earlierOpen = !this.#earlierOpen;
      this.#render();
    });
    this.delegate('click', '[data-onboard]', (_e, el) =>
      this.#startTrip(Number(el.dataset.dep))
    );
    this.delegate('click', '.dep', (_e, el) => {
      const dep = Number(el.dataset.dep);
      this.#selected = this.#selected === dep ? null : dep;
      this.#render();
    });
    this.delegate('click', '[data-clear]', () => this.#endTrip());
    this.delegate('click', '[data-arrived-end]', () => this.#endTrip());
    this.delegate('click', '[data-track]', () =>
      this.#watch === null ? this.#startTracking() : this.#stopTracking()
    );
    this.delegate('click', '[data-alarm-ok]', () => {
      $<HTMLElement>(this, '[data-alarm]').hidden = true;
      navigator.vibrate?.(0);
    });
    this.delegate('click', '[data-arrived-send]', () =>
      this.#shareText(`Arrived at ${this.#trip?.home ?? ''} 🚆`)
    );
    this.delegate('click', '[data-send]', () => this.#send());
    this.delegate('click', '[data-share]', () => this.#send());
    this.delegate('click', '[data-how-link]', (e) => {
      e.preventDefault();
      const how = $<HTMLDetailsElement>(this, '[data-how]');
      how.open = true;
      how.scrollIntoView({ behavior: 'smooth', block: 'start' });
      (how.querySelector('summary') as HTMLElement).focus({
        preventScroll: true,
      });
    });
    this.delegate('click', '[data-shared-dismiss]', () => {
      this.#shared = null;
      saveShared(null);
      this.#render();
    });

    const recovered = await recoverSettings();
    if (recovered) {
      this.#settings = recovered;
      this.#from.value = recovered.from;
      this.#home.value = recovered.home;
    }

    // The favourite you chose to open on; otherwise your usual trip at this
    // time of day (to the city in the morning, home later).
    const opening = defaultFavourite(this.#settings.favourites);
    if (!this.#trip && !incoming && this.query.depart !== '1' && opening) {
      this.#settings = {
        ...this.#settings,
        from: opening.from,
        home: opening.to,
      };
      this.#from.value = opening.from;
      this.#home.value = opening.to;
      saveSettings(this.#settings);
    } else if (!this.#trip && !incoming && this.query.depart !== '1') {
      const clock = melbourneClock(new Date());
      const usual = usualDirection(this.#history, clock);
      if (
        usual &&
        (norm(usual.from) !== norm(this.#settings.from) ||
          norm(usual.to) !== norm(this.#settings.home))
      ) {
        this.#settings = {
          ...this.#settings,
          from: usual.from,
          home: usual.to,
        };
        this.#from.value = usual.from;
        this.#home.value = usual.to;
        saveSettings(this.#settings);
        const note = $<HTMLElement>(this, '[data-commute-note]');
        note.textContent = `Showing your usual ${clock.minutes < 12 * 60 ? 'morning' : 'afternoon and evening'} trip.`;
        note.hidden = false;
      }
    }

    // Offline first: calculate from what is on the phone straight away,
    // then bring the timetables up to date if the network allows.
    this.#timetables = await loadTimetables();
    this.#entries = (await loadCatalogue()).entries;
    this.#render();
    if (this.query.depart === '1') {
      history.replaceState(null, '', location.pathname);
      if (this.#timetables.length) this.#startTrip();
    }
    this.#needPacks();
    const result = await sync(this.#want());
    this.#timetables = result.timetables;
    this.#entries = result.entries;
    if (this.#needPacks()) await this.#syncPacks();
    if (this.query.depart === '1' && !this.#trip && this.#timetables.length)
      this.#startTrip();
    this.#status(result);
    this.#render();
    this.#showOffline();
  }

  connected() {
    document.addEventListener('visibilitychange', this.#onVisible);
    this.#timer = window.setInterval(() => this.#render(), 20_000);
    this.#ticker = window.setInterval(() => {
      if (!document.hidden) this.#tick();
    }, 1000);
    addEventListener('online', this.#onConnectivity);
    addEventListener('offline', this.#onConnectivity);
  }

  disconnectedCallback() {
    this.#stopTracking();
    document.removeEventListener('visibilitychange', this.#onVisible);
    window.clearInterval(this.#timer);
    window.clearInterval(this.#ticker);
    removeEventListener('online', this.#onConnectivity);
    removeEventListener('offline', this.#onConnectivity);
  }

  #onConnectivity = () => {
    this.#showOffline();
    if (navigator.onLine) {
      sync(this.#want()).then((r) => {
        this.#timetables = r.timetables;
        this.#entries = r.entries;
        this.#status(r);
        this.#render();
      });
    }
  };

  #saveStations() {
    $<HTMLElement>(this, '[data-commute-note]').hidden = true;
    this.#settings = {
      ...this.#settings,
      from: this.#from.value.trim(),
      home: this.#home.value.trim(),
    };
    this.#selected = null;
    saveSettings(this.#settings);
    this.#render();
    if (this.#needPacks()) void this.#syncPacks();
  }

  /**
   * First open: which network? GPS with a tap, or the list (the time zone's
   * guess marked). Once chosen it's the default; the header changes it.
   */
  #welcome() {
    const note = takeNote();
    if (note) {
      const el = $<HTMLElement>(this, '[data-commute-note]');
      el.textContent = note;
      el.hidden = false;
    }
    const card = $<HTMLElement>(this, '[data-welcome]');
    card.hidden = regionChosen();
    if (card.hidden) return;
    const n = REGIONS.length;
    $(this, '[data-welcome-cover]').textContent =
      `Arrivals covers ${n} networks so far, and more are on the way.`;
    ($(this, '[data-welcome-ask]') as HTMLAnchorElement).href = addRegionUrl();
    const choose = (id: string, note?: string) => {
      moveToRegion(id);
      if (note) noteForNextScreen(note);
      const router = Router.instance;
      if (router) void router.navigate(router.currentPath || '/');
    };
    const guess = currentRegion().id;
    // One group per country, each network a large button.
    const button = (r: (typeof REGIONS)[number]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'welcome-region';
      const name = document.createElement('span');
      name.className = 'welcome-name';
      name.textContent = r.short;
      const network = document.createElement('span');
      network.className = 'welcome-network';
      network.textContent = r.network;
      b.append(name, ' ', network);
      if (r.id === guess) {
        const tag = document.createElement('span');
        tag.className = 'welcome-tag';
        tag.textContent = 'Suggested';
        b.append(' ', tag);
      }
      b.addEventListener('click', () => choose(r.id));
      const li = document.createElement('li');
      li.append(b);
      return li;
    };
    $(this, '[data-welcome-list]').replaceChildren(
      ...byCountry(REGIONS).map((g) => {
        const li = document.createElement('li');
        const id = `welcome-country-${g.country}`;
        const heading = document.createElement('p');
        heading.className = 'welcome-country';
        heading.id = id;
        heading.textContent = g.name;
        const group = document.createElement('div');
        group.setAttribute('role', 'group');
        group.setAttribute('aria-labelledby', id);
        const list = document.createElement('ul');
        list.className = 'welcome-regions';
        list.append(...g.regions.map(button));
        group.append(heading, list);
        li.append(group);
        return li;
      })
    );
    const status = $<HTMLElement>(this, '[data-welcome-status]');
    const find = $<HTMLButtonElement>(this, '[data-welcome-find]');
    find.hidden = !('geolocation' in navigator);
    find.addEventListener('click', () => {
      status.textContent = 'Finding where you are…';
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const r = regionAt(REGIONS, coords.latitude, coords.longitude);
          if (r)
            choose(
              r.id,
              `You're in ${r.short}. Change it any time at the top of the screen.`
            );
          else
            status.textContent =
              "Your area isn't covered yet. Choose a network below, or ask for yours.";
        },
        (err) => {
          status.textContent =
            err.code === err.PERMISSION_DENIED
              ? `${locationRefused(navigator.userAgent)} Or choose your network below.`
              : "Couldn't get your location. Choose your network below.";
        },
        { maximumAge: 0, timeout: 15_000 }
      );
    });
  }

  /** The optional packs and pack lines to keep on the phone (pack-choices.ts). */
  #want(): { packs: string[]; lines: string[] } {
    return want(this.#settings, this.#entries);
  }

  /**
   * Whether the trip needs pack lines that aren't on the phone yet. Unless
   * that pack is off (then the screen says so), they're added: true means
   * download them now.
   */
  #needPacks(): boolean {
    const r = needs(
      this.#settings,
      this.#entries,
      [this.#settings.from, this.#settings.home],
      currentRegion().packs ?? {}
    );
    if (r.settings !== this.#settings) {
      this.#settings = r.settings;
      saveSettings(this.#settings);
    }
    if (r.note) {
      const note = $<HTMLElement>(this, '[data-commute-note]');
      note.textContent = r.note;
      note.hidden = false;
    }
    return r.download;
  }

  async #syncPacks() {
    const r = await sync(this.#want());
    this.#timetables = r.timetables;
    this.#entries = r.entries;
    this.#render();
  }

  /** "Departing now" (no `dep`), or "I'm on the 17:58" (`dep`). */
  #startTrip(dep?: number) {
    const clock = melbourneClock(new Date());
    // From your location, the trip is from the stop you walk to.
    let from = this.#settings.from;
    if (from === HERE) {
      const list = this.#journeys(HERE, this.#settings.home, clock);
      const j =
        (dep !== undefined && list.find((x) => x.dep === dep)) ||
        upcoming(list, clock.minutes, 1)[0] ||
        list.at(-1);
      from = j?.walkStart?.to ?? from;
    }
    this.#trip = {
      from,
      home: this.#settings.home,
      date: clock.date,
      boardedAt: clock.minutes,
      ...(dep !== undefined ? { dep, onboard: true } : {}),
    };
    this.#selected = null;
    this.#live = null;
    this.#fixAt = null;
    this.#gpsNote = '';
    this.#alarmFired = false;
    this.#arrivedShown = false;
    saveTrip(this.#trip);
    // Remember it, to learn your commute.
    const est = this.#estimate(
      this.#trip,
      this.#journeys(this.#trip.from, this.#trip.home, clock)
    );
    this.#history = remember(this.#history, {
      date: clock.date,
      weekday: clock.weekday,
      minutes: clock.minutes,
      from: this.#trip.from,
      to: this.#trip.home,
      ...(est ? { dep: est.journey.dep } : {}),
    });
    saveHistory(this.#history);
    this.#render();
    $<HTMLElement>(this, '[data-board]').scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
  }

  #endTrip() {
    this.#stopTracking();
    this.#trip = null;
    this.#live = null;
    this.#fixAt = null;
    this.#alarmFired = false;
    this.#arrivedShown = false;
    saveTrip(null);
    $<HTMLElement>(this, '[data-alarm]').hidden = true;
    $<HTMLElement>(this, '[data-arrived]').hidden = true;
    this.#render();
  }

  #onVisible = () => {
    if (document.visibilityState === 'visible' && this.#watch !== null)
      this.#keepAwake();
  };

  #keepAwake() {
    const wl = (
      navigator as Navigator & {
        wakeLock?: {
          request(type: 'screen'): Promise<{ release(): Promise<void> }>;
        };
      }
    ).wakeLock;
    wl?.request('screen')
      .then((lock) => (this.#wakeLock = lock))
      .catch(() => {});
  }

  #startTracking() {
    if (!navigator.geolocation) {
      this.#gpsNote = "This phone's browser can't share its location.";
      this.#render();
      return;
    }
    this.#keepAwake();
    // Sound and notifications need a tap first: this is it.
    try {
      this.#audio ??= new AudioContext();
    } catch {
      /* no Web Audio */
    }
    if (
      this.#settings.alarm !== false &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      Notification.requestPermission().catch(() => {});
    }
    this.#gpsNote = 'Waiting for your position…';
    this.#watch = navigator.geolocation.watchPosition(
      (p) => this.#onFix({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (err) => {
        this.#gpsNote =
          err.code === err.PERMISSION_DENIED
            ? locationRefused(navigator.userAgent)
            : "Can't get a position right now.";
        if (err.code === err.PERMISSION_DENIED) this.#stopTracking(false);
        this.#render();
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 30_000 }
    );
    this.#render();
  }

  #stopTracking(clearNote = true) {
    if (this.#watch !== null) navigator.geolocation.clearWatch(this.#watch);
    this.#watch = null;
    this.#wakeLock?.release().catch(() => {});
    this.#wakeLock = null;
    this.#live = null;
    this.#fixAt = null;
    if (clearNote) this.#gpsNote = '';
    if (this.isConnected) this.#render();
  }

  #onFix(pos: { lat: number; lon: number }) {
    const t = this.#trip;
    const clock = melbourneClock(new Date());
    const day = t && this.#tripDay(t.date, clock);
    if (!t || !day) return;
    const list = this.#journeys(t.from, t.home, day.clock);
    const est = this.#estimate(t, list);
    let journey = est?.journey;
    let live = journey ? follow(journey, pos, day.now) : null;
    if ((!live || live.early > 5) && !t.onboard) {
      // "Departing now" guessed a service; GPS can tell which one you're really on.
      const found = list
        .filter((j) => j.dep <= day.now && day.now - j.dep <= 180)
        .map((j) => ({ j, l: follow(j, pos, day.now) }))
        .filter(
          (x): x is { j: Journey; l: Live } => x.l !== null && x.l.early <= 5
        )
        .sort((a, b) => a.l.delay - b.l.delay)[0];
      if (found) {
        journey = found.j;
        live = found.l;
        this.#trip = { ...t, dep: found.j.dep };
        saveTrip(this.#trip);
      }
    }
    if (!live || !journey) {
      this.#live = null;
      this.#fixAt = null;
      this.#gpsNote = journey?.path?.some((p) => p.lat !== undefined)
        ? `Not on the line of the ${formatTime(journey.dep)} yet.`
        : "This service's timetable has no map positions, so it can't be followed by GPS.";
      this.#render();
      return;
    }
    this.#live = { ...live, dep: journey.dep };
    this.#fixAt = Date.now();
    this.#gpsNote = '';
    const minutes = this.#settings.alarmMinutes ?? 3;
    if (
      this.#settings.alarm !== false &&
      !this.#alarmFired &&
      (live.minutesLeft <= minutes || live.kmToGo < 2)
    ) {
      this.#alarmFired = true;
      this.#soundAlarm(t.home, Math.max(0, live.minutesLeft));
    }
    if (!this.#arrivedShown && live.kmToGo < 0.6 && live.minutesLeft <= 2) {
      this.#arrivedShown = true;
      this.#showArrived(t.home);
    }
    this.#render();
  }

  #soundAlarm(home: string, minutes: number) {
    const text =
      minutes > 0
        ? `${home} is next. About ${duration(minutes)}.`
        : `${home} is next.`;
    $(this, '[data-alarm-text]').textContent = text;
    $<HTMLElement>(this, '[data-alarm]').hidden = false;
    navigator.vibrate?.([500, 200, 500, 200, 900]);
    const ctx = this.#audio;
    if (ctx) {
      ctx.resume().catch(() => {});
      [0, 0.45, 0.9].forEach((at) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
        gain.gain.exponentialRampToValueAtTime(
          0.4,
          ctx.currentTime + at + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          ctx.currentTime + at + 0.35
        );
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + at);
        osc.stop(ctx.currentTime + at + 0.4);
      });
    }
    if ('Notification' in window && Notification.permission === 'granted') {
      const options = {
        body: text,
        tag: 'stop-alarm',
        requireInteraction: true,
      } as NotificationOptions;
      const reg = navigator.serviceWorker?.controller
        ? navigator.serviceWorker.ready
        : null;
      (reg
        ? reg.then((r) => r.showNotification('Your stop is next', options))
        : Promise.reject()
      ).catch(() => {
        try {
          new Notification('Your stop is next', options);
        } catch {
          /* notifications not allowed here */
        }
      });
    }
  }

  #showArrived(home: string) {
    $(this, '[data-arrived-title]').textContent = `Arrived at ${home}?`;
    const text = $<HTMLAnchorElement>(this, '[data-arrived-text]');
    const send = $<HTMLButtonElement>(this, '[data-arrived-send]');
    const href = this.#settings.contactTel
      ? smsHref(this.#settings.contactTel, `Arrived at ${home} 🚆`)
      : null;
    text.hidden = !href;
    send.hidden = !!href;
    if (href) {
      text.href = href;
      text.innerHTML = icons.message;
      text.append(`Text ${this.#settings.contactName || 'them'}: arrived`);
    }
    $<HTMLElement>(this, '[data-arrived]').hidden = false;
  }

  async #shareText(text: string) {
    try {
      if (navigator.share) await navigator.share({ text });
      else await navigator.clipboard.writeText(text);
    } catch {
      /* closed the share sheet */
    }
  }

  /** Opens the share sheet (or copies) with your ETA: the text, plus a live link if turned on. */
  async #send() {
    if (!this.#current) {
      if (this.#preview)
        await this.#shareText(
          plannedMessage(
            this.#settings.home,
            this.#preview,
            melbourneClock(new Date()).minutes,
            this.#settings.message,
            this.#settings.contactName
          )
        );
      return;
    }
    const { trip, est } = this.#current;
    const { name, includeLink } = this.#settings;
    const url = includeLink
      ? tripUrl(document.baseURI, toShared(trip, est, name))
      : undefined;
    const text = includeLink
      ? shareText(trip.from, trip.home, est, name)
      : textMessage(
          trip.home,
          est,
          trip.onboard,
          this.#settings.message,
          this.#settings.contactName
        );
    const status = $<HTMLElement>(this, '[data-share-status]');
    const say = (msg: string) => {
      status.textContent = msg;
      status.hidden = false;
      window.setTimeout(() => (status.hidden = true), 6000);
    };
    try {
      if (navigator.share) {
        await navigator.share(url ? { text, url } : { text });
        return;
      }
      await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
      say('Copied. Paste it into a message.');
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      say(url ? `${text} ${url}` : text);
    }
  }

  /** The clock for a trip's service day, or null once it's over (yesterday's trips last until 6am). */
  #tripDay(date: string, clock: Clock): { clock: Clock; now: number } | null {
    if (date === clock.date) return { clock, now: clock.minutes };
    if (date === shiftDate(clock.date, -1) && clock.minutes <= 6 * 60) {
      return {
        clock: {
          date,
          weekday: (clock.weekday + 6) % 7,
          minutes: clock.minutes + 24 * 60,
        },
        now: clock.minutes + 24 * 60,
      };
    }
    return null;
  }

  #journeys(from: string, home: string, clock: Clock) {
    if (from === HERE)
      return this.#here
        ? journeysFromHere(this.#timetables, this.#here.at, home, clock)
        : [];
    return journeysAround(this.#timetables, from, home, clock);
  }

  /** One location fix for planning from here (asked for only once you chose it). */
  #locate() {
    if (this.#hereState === 'finding') return;
    if (!('geolocation' in navigator)) {
      this.#hereState = 'failed';
      this.#renderHere();
      return;
    }
    this.#hereState = 'finding';
    this.#renderHere();
    navigator.geolocation.getCurrentPosition(
      (p) => {
        this.#here = {
          at: { lat: p.coords.latitude, lon: p.coords.longitude },
          time: Date.now(),
        };
        this.#hereState = 'idle';
        this.#render();
      },
      (err) => {
        this.#hereState =
          err.code === err.PERMISSION_DENIED ? 'refused' : 'failed';
        this.#render();
      },
      { maximumAge: 60_000, timeout: 20_000 }
    );
  }

  /** What planning from here needs you to know: finding you, refused, or nothing in reach. */
  #renderHere() {
    const box = $<HTMLElement>(this, '[data-here-note]');
    const text = $<HTMLElement>(box, '[data-here-text]');
    const plan = $<HTMLButtonElement>(box, '[data-here-plan]');
    plan.hidden = true;
    if (this.#settings.from !== HERE) {
      box.hidden = true;
      return;
    }
    let say = '';
    if (this.#hereState === 'finding') say = 'Finding your location…';
    else if (this.#hereState === 'refused')
      say = locationRefused(navigator.userAgent);
    else if (this.#hereState === 'failed')
      say = "Couldn't find your location. Try again, or choose a station.";
    else if (this.#here) {
      const near = stopsNear(this.#timetables, this.#here.at);
      if (!near.stops.length && near.nearest) {
        const km = (near.nearest.metres / 1000).toFixed(1);
        say = `No stop within a ${Math.round(REACH_M / 80) + 2} minute walk. The nearest is ${near.nearest.name}, ${km} km away.`;
        plan.textContent = `Plan from ${near.nearest.name}`;
        plan.dataset.station = near.nearest.name;
        plan.hidden = false;
      } else if (near.stops.length)
        say = `From your location: walking to ${near.stops
          .slice(0, 3)
          .map((s) => `${s.name} (${s.minutes} min)`)
          .join(', ')}.`;
    }
    text.textContent = say;
    box.hidden = !say;
  }

  #estimate(trip: SavedTrip, list: Journey[]): Estimate | null {
    if (trip.dep !== undefined) {
      const journey = list.find((j) => j.dep === trip.dep);
      if (journey) {
        const delay = trip.onboard
          ? 0
          : Math.max(0, trip.boardedAt - journey.dep);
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
    const options = stationGroups(
      this.#entries.length
        ? this.#entries
        : this.#timetables.map((t) => t.entry),
      currentRegion().labels
    );
    // "Your location" first in From, where the phone can find you.
    this.#from.options =
      'geolocation' in navigator
        ? [{ name: HERE, group: 'Near you' }, ...options]
        : options;
    this.#home.options = options;

    this.#renderShared(clock);
    this.#renderFavourites();
    // From your location: a fix no older than five minutes.
    if (
      from === HERE &&
      this.#hereState === 'idle' &&
      (!this.#here || Date.now() - this.#here.time > 5 * 60_000)
    )
      this.#locate();
    this.#renderHere();

    const list = this.#journeys(from, home, clock);
    const t = this.#trip;
    const day = t && this.#tripDay(t.date, clock);
    if (t && !day) {
      this.#trip = null;
      saveTrip(null);
    }
    let tripEst =
      this.#trip && day
        ? this.#estimate(
            this.#trip,
            this.#journeys(t!.from, t!.home, day.clock)
          )
        : null;
    // Following by GPS: the delay where you actually are replaces the guess.
    if (tripEst && this.#live && this.#live.dep === tripEst.journey.dep) {
      tripEst = { ...tripEst, delay: this.#live.delay, eta: this.#live.eta };
    }
    const selected =
      this.#selected !== null
        ? list.find((j) => j.dep === this.#selected)
        : undefined;
    if (this.#selected !== null && !selected) this.#selected = null;
    const next = upcoming(list, clock.minutes, 1)[0];
    this.#usualDep = usualService(this.#history, from, home, clock);
    // Your usual service is under way and you haven't said anything: ask.
    const usual = list.find((j) => j.dep === this.#usualDep);
    const prompt =
      !this.#trip &&
      !selected &&
      usual &&
      usual.dep <= clock.minutes &&
      clock.minutes - usual.dep <= 90 &&
      clock.minutes < usual.arr
        ? usual
        : undefined;
    this.#prompting = !!prompt;
    this.#scheduleWorks(clock);

    this.#current =
      this.#trip && tripEst ? { trip: this.#trip, est: tripEst } : null;
    this.#renderBoard(
      clock,
      day?.now ?? clock.minutes,
      tripEst,
      selected ?? prompt,
      next
    );
    this.#renderDepartures(list, clock.minutes, tripEst?.journey);
    this.#renderActions(tripEst, selected ?? prompt, next);
  }

  /** Works on the days ahead: worked out once per trip and day, after the screen is up. */
  #scheduleWorks(clock: Clock) {
    const { from, home } = this.#settings;
    const key = `${from}|${home}|${clock.date}|${this.#timetables.length}`;
    if (key === this.#worksFor || !this.#timetables.length) return;
    this.#worksFor = key;
    // A day at a time, so the page stays responsive (each day is a few ms);
    // dropped if the trip changes meanwhile.
    const breathe = () =>
      new Promise<boolean>((done) =>
        window.setTimeout(
          () => done(this.#worksFor === key && this.isConnected),
          0
        )
      );
    void worksAheadGently(
      this.#timetables,
      from,
      home,
      clock,
      14,
      breathe
    ).then((ahead) => {
      if (!ahead) return;
      const warnings = groupWarnings(ahead).slice(0, 4);
      const section = $<HTMLElement>(this, '[data-works]');
      $(this, '[data-works-list]').replaceChildren(
        ...warnings.map((w) =>
          Object.assign(document.createElement('li'), { textContent: w.text })
        )
      );
      section.hidden = warnings.length === 0;
    });
  }

  #renderBoard(
    clock: Clock,
    nowOnTripDay: number,
    tripEst: Estimate | null,
    selected?: Journey,
    next?: Journey
  ) {
    const t = this.#trip;
    const title = $(this, '[data-board-title]');
    const chip = $<HTMLElement>(this, '[data-chip]');
    const legs = $(this, '[data-legs-extra]');
    const how = $(this, '[data-assumption]');
    $<HTMLElement>(this, '[data-clear]').hidden = !(t && tripEst) || !!selected;
    const track = $<HTMLButtonElement>(this, '[data-track]');
    const liveLine = $<HTMLElement>(this, '[data-live]');
    const tracking = this.#watch !== null;
    const followable = !!tripEst?.journey.path?.some(
      (p) => p.lat !== undefined
    );
    track.hidden = !(t && tripEst && !selected && (followable || tracking));
    track.textContent = tracking ? 'Stop following' : 'Follow by GPS';
    liveLine.hidden = !(
      t &&
      tripEst &&
      !selected &&
      (tracking || this.#gpsNote)
    );
    liveLine.textContent = this.#live
      ? `Following by GPS, near ${this.#live.near}`
      : this.#gpsNote;
    chip.hidden = true;
    chip.className = 'chip';
    // "Updated 16:45:12": GPS positions are coming in for this trip.
    const following =
      t && tripEst && !selected && this.#live?.dep === tripEst.journey.dep;
    $<HTMLElement>(this, '[data-updated]').hidden = !(following && this.#fixAt);

    const show = (
      j: Journey | undefined,
      eta: number | undefined,
      to: string,
      now: number,
      on?: { delay: number; gps: boolean }
    ) => {
      $(this, '[data-eta]').textContent =
        eta === undefined ? '--:--' : formatTime(eta);
      $<HTMLElement>(this, '[data-eta-label]').hidden = eta === undefined;
      $(this, '[data-eta-place]').textContent = j ? `at ${to}` : '';
      // To the second: the clock's minutes plus this minute's seconds
      // (Melbourne is a whole number of minutes from UTC).
      const exact = now + new Date().getSeconds() / 60;
      this.#arriveAt =
        eta === undefined ? null : Date.now() + (eta - exact) * 60_000;
      this.#tick();
      this.#renderLine(j, on && { now: exact, ...on });
      // The rows say the changes and platform; on its own, only booking. Without a
      // drawable route (no path), the plan in words.
      const drawn = !$<HTMLElement>(this, '[data-line]').hidden;
      legs.innerHTML = j ? legsHtml(j, drawn) : '';
    };

    if (selected) {
      const left = selected.dep < clock.minutes;
      title.textContent = this.#prompting
        ? `On your usual ${formatTime(selected.dep)}?`
        : left
          ? `If you're on the ${formatTime(selected.dep)}`
          : `If you catch the ${formatTime(selected.dep)}`;
      show(selected, selected.arr, this.#settings.home, clock.minutes);
      how.textContent =
        `The ${formatTime(selected.dep)} ${modeName(selected.mode)} from ${this.#settings.from} is timetabled to ` +
        `reach ${this.#settings.home} at ${formatTime(selected.arr)}. This assumes it runs on time.` +
        changeSentence(selected) +
        temporarySentence(selected);
      return;
    }

    if (t && tripEst) {
      const j = tripEst.journey;
      title.textContent = `On the ${formatTime(j.dep)} ${modeName(j.mode)}`;
      chip.hidden = false;
      const gps = this.#live && this.#live.dep === j.dep;
      if (tripEst.delay > 0) {
        chip.textContent = `${duration(tripEst.delay)} late`;
        chip.classList.add('chip--late');
      } else {
        chip.textContent = 'On time';
        chip.classList.add('chip--ontime');
      }
      show(j, tripEst.eta, t.home, nowOnTripDay, {
        delay: tripEst.delay,
        gps: !!gps,
      });
      const sched = `the ${formatTime(j.dep)} ${modeName(j.mode)} from ${t.from}`;
      how.textContent =
        (gps
          ? `Following you by GPS on ${sched}: from where you are, it's ${tripEst.delay > 0 ? `running ${duration(tripEst.delay)} late` : 'on time'}. ` +
            `It's timetabled to reach ${t.home} at ${formatTime(j.arr)}, so you should arrive at ${formatTime(tripEst.eta)}.`
          : t.onboard
            ? `You said you're on ${sched}, so it's taken to be running on time. It's timetabled to reach ${t.home} at ${formatTime(j.arr)}.`
            : tripEst.delay > 0
              ? `You pressed "Departing now" at ${formatTime(tripEst.boardedAt)}. The last service before then was ${sched}, ` +
                `so we've assumed that's yours and it's running ${duration(tripEst.delay)} late. It's timetabled to reach ` +
                `${t.home} at ${formatTime(j.arr)}; add the delay and, all things being equal, you arrive at ${formatTime(tripEst.eta)}.`
              : `You're on ${sched}, running on time. It's timetabled to reach ${t.home} at ${formatTime(j.arr)}.`) +
        changeSentence(j, tripEst.delay > 0) +
        temporarySentence(j) +
        ' On a different service? Tap it in Departures.';
      return;
    }

    if (t && !tripEst) {
      title.textContent = 'No service found';
      show(undefined, undefined, t.home, clock.minutes);
      how.textContent = `No service from ${t.from} to ${t.home} in the last three hours or later today.`;
      $<HTMLElement>(this, '[data-clear]').hidden = false;
      return;
    }

    if (next) {
      title.textContent = `Next ${modeName(next.mode)} ${formatTime(next.dep)}`;
      show(next, next.arr, this.#settings.home, clock.minutes);
      how.textContent =
        `The next service from ${this.#settings.from} leaves at ${formatTime(next.dep)} and is timetabled to reach ` +
        `${this.#settings.home} at ${formatTime(next.arr)}. Press "Departing now" when you leave, or tap the service you're on.` +
        changeSentence(next) +
        temporarySentence(next);
    } else {
      title.textContent = this.#journeys(
        this.#settings.from,
        this.#settings.home,
        clock
      ).length
        ? 'No more services today'
        : 'No services today';
      show(undefined, undefined, this.#settings.home, clock.minutes);
      how.textContent = this.#timetables.length
        ? `No more services from ${this.#settings.from} to ${this.#settings.home} today.`
        : 'Timetables are still loading.';
    }
  }

  /** Every second: the countdown, and how long ago GPS last updated. */
  #tick() {
    const countdown = $(this, '[data-countdown]');
    const secs = $(this, '[data-seconds]');
    if (this.#arriveAt === null) {
      countdown.textContent = '';
      secs.textContent = '';
    } else {
      const left = Math.round((this.#arriveAt - Date.now()) / 1000);
      const min = Math.floor(left / 60);
      const s = String(left % 60).padStart(2, '0');
      countdown.textContent =
        left <= 0
          ? left > -30 * 60
            ? 'due now'
            : 'arrived'
          : min === 0
            ? `in ${left} s`
            : `in ${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`}`;
      secs.textContent = left > 0 && min > 0 ? ` ${s} s` : '';
    }
    const updated = $<HTMLElement>(this, '[data-updated]');
    if (!updated.hidden && this.#fixAt) {
      updated.textContent = `Updated ${clockTime(this.#fixAt)}`;
      updated.classList.toggle(
        'updated--stale',
        Date.now() - this.#fixAt > 60_000
      );
    }
  }

  /**
   * The trip down the page: where you get on, each ride or walk (its stops
   * folded), each change and where you get off, on a line coloured and
   * patterned by mode (mode-style.ts), with the vehicle on it when you're aboard.
   */
  #renderLine(
    j: Journey | undefined,
    on?: { now: number; delay: number; gps: boolean }
  ) {
    const box = $<HTMLElement>(this, '[data-line]');
    const r = j ? journeyRows(j, on?.now, on?.delay ?? 0) : null;
    box.hidden = !r;
    if (!r || !j) {
      box.replaceChildren();
      return;
    }
    const el = (tag: string, cls: string, text?: string) => {
      const e = document.createElement(tag);
      e.className = cls;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const last = r.rows.length - 1;
    // Which trip this is, so legs opened on it stay open when the board redraws.
    const tripKey = `${j.dep}|${j.arr}|${r.model.stops[0].name}|${r.model.stops[r.model.stops.length - 1].name}`;
    if (tripKey !== this.#openTrip) {
      this.#openTrip = tripKey;
      this.#openLegs.clear();
    }
    // A piece of line in a mode's colour and pattern (mode-style.ts).
    const rail = (mode: string, cls: string) => {
      const look = styleOf(mode);
      const e = el(
        'span',
        `line-rail ${cls}${look.double ? ' line-rail--double' : ''}`
      );
      e.setAttribute('aria-hidden', 'true');
      e.style.setProperty('--seg-colour', look.colour);
      e.style.setProperty('--seg-width', `${look.width}px`);
      e.style.setProperty('--seg-image', railImage(look));
      e.style.setProperty(
        '--seg-fill',
        look.dashes.length ? 'transparent' : look.colour
      );
      return e;
    };
    const legMode = (k: number) => {
      const row = r.rows[k];
      return row?.type === 'leg' ? row.look : undefined;
    };
    const stopItem = (row: StopRow, i: number) => {
      const li = el('li', `line-row line-row--${row.kind}`);
      const dot = el(
        'span',
        `line-stop line-stop--${row.kind}${row.passed ? ' is-passed' : ''}`
      );
      dot.setAttribute('aria-hidden', 'true');
      const name = el(
        'span',
        `line-name${row.kind === 'end' ? ' line-end' : row.kind === 'change' ? ' line-label' : ''}`,
        row.name
      );
      li.append(dot, name, el('span', 'line-time', row.time));
      // The line through this row: into the dot from the leg above, out to the leg below.
      const above = legMode(i - 1);
      const below = legMode(i + 1);
      if (above) li.append(rail(above, 'line-rail--in'));
      if (below) li.append(rail(below, 'line-rail--out'));
      if (row.note) {
        const note = el('span', 'line-note');
        if (row.spoken) {
          const shown = el('span', '', row.note);
          shown.setAttribute('aria-hidden', 'true');
          note.append(shown, el('span', 'sr-only', row.spoken));
        } else note.textContent = row.note;
        li.append(note);
      }
      if (i === 0) li.classList.add('line-row--first');
      if (i === last) li.classList.add('line-row--last');
      return li;
    };
    const list = el('ol', 'line-list');
    list.setAttribute('aria-label', 'Your trip');
    r.rows.forEach((row, i) => {
      if (row.type === 'stop') {
        list.append(stopItem(row, i));
        return;
      }
      const leg = el(
        'li',
        `line-leg line-seg line-seg--${row.mode.toLowerCase()}`
      );
      leg.style.setProperty('--seg-colour', styleOf(row.look).colour);
      const line = rail(row.look, 'line-rail--leg');
      const label = el('span', 'line-mode');
      label.innerHTML = modeIcon(row.look);
      label.append(el('span', '', row.label));
      const here = r.vehicle?.leg === i;
      if (row.stops.length) {
        const more = el('details', 'line-more') as HTMLDetailsElement;
        const summary = el('summary', '');
        summary.append(label);
        const inner = el('ol', 'line-list line-list--inner');
        row.stops.forEach((s) => inner.append(stopItem(s, -1)));
        more.append(summary, inner);
        // Folded until you open them; kept open across redraws of the same trip.
        const key = `${tripKey}|${i}`;
        more.open = this.#openLegs.has(key);
        more.addEventListener('toggle', () => {
          if (more.open) this.#openLegs.add(key);
          else this.#openLegs.delete(key);
        });
        leg.append(line, more);
      } else leg.append(line, label);
      if (here && r.vehicle) {
        const v = el('span', `line-train${on?.gps ? ' line-train--gps' : ''}`);
        v.setAttribute('aria-hidden', 'true');
        v.style.setProperty('--part', `${(r.vehicle.part * 100).toFixed(1)}%`);
        v.innerHTML = modeIcon(r.vehicle.mode);
        leg.append(v);
      }
      list.append(leg);
    });

    const caption = el('p', 'line-caption');
    const icons = el('span', 'line-modes');
    icons.setAttribute('aria-hidden', 'true');
    icons.innerHTML = [
      j.mode,
      ...changesOf(j).flatMap((c) =>
        c.walkFrom ? ['WALK', c.mode] : [c.mode]
      ),
    ]
      .map(modeIcon)
      .join('');
    const stops = r.model.stops;
    caption.append(
      icons,
      el(
        'span',
        'sr-only',
        `${stops[0].name} to ${stops[stops.length - 1].name}: `
      ),
      el('span', '', r.model.summary + (on?.gps ? ' (GPS)' : ''))
    );
    box.replaceChildren(caption, list);
  }

  #renderFavourites() {
    const list = favourites(this.#settings.favourites);
    const here = { from: this.#settings.from, to: this.#settings.home };
    const sr = (text: string) => {
      const s = document.createElement('span');
      s.className = 'sr-only';
      s.textContent = text;
      return s;
    };
    $(this, '[data-fav-list]').replaceChildren(
      ...list.map((f) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'fav';
        b.dataset.fav = '';
        b.dataset.from = f.from;
        b.dataset.to = f.to;
        b.setAttribute('aria-pressed', String(isFavourite([f], here)));
        const arrow = document.createElement('span');
        arrow.className = 'fav-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '→';
        b.append(f.from, arrow, sr(' to '), f.to);
        return b;
      })
    );
    $(this, '[data-fav-save]').setAttribute(
      'aria-pressed',
      String(isFavourite(list, here))
    );
  }

  #toggleFavourite() {
    const here = { from: this.#settings.from, to: this.#settings.home };
    const r = toggleFavourite(this.#settings.favourites, here);
    const note = $<HTMLElement>(this, '[data-commute-note]');
    if (r.full) {
      note.textContent = `You can keep ${MAX_FAVOURITES} favourite trips. Remove one in Settings to save this one.`;
      note.hidden = false;
      return;
    }
    note.hidden = true;
    this.#settings = { ...this.#settings, favourites: r.list };
    saveSettings(this.#settings);
    this.#renderFavourites();
  }

  #renderDepartures(list: Journey[], now: number, current?: Journey) {
    $(this, '[data-dep-title]').textContent =
      `Departures to ${this.#settings.home}`;
    const ol = $<HTMLOListElement>(this, '[data-upcoming]');
    const row = $<HTMLTemplateElement>(this, 'template[data-row]');
    // The whole day; yesterday's late services only while they're recent.
    const shown = list.filter((j) => j.dep >= 0 || now - j.dep <= RECENT);
    const sr = (text: string) => {
      const span = document.createElement('span');
      span.className = 'sr-only';
      span.textContent = text;
      return span;
    };
    // Shown from the last service that left; the ones before it fold away.
    let lastLeft = -1;
    shown.forEach((j, i) => {
      if (j.dep < now) lastLeft = i;
    });
    const earlier: HTMLElement[] = [];
    const items: HTMLElement[] = [];
    let nowLine: HTMLElement | null = null;
    for (const [i, j] of shown.entries()) {
      if (!nowLine && j.dep >= now) {
        nowLine = document.createElement('li');
        nowLine.className = 'dep-now-line';
        nowLine.dataset.nowLine = '';
        nowLine.textContent = `Now, ${formatTime(now)}`;
        items.push(nowLine);
      }
      const li = row.content.firstElementChild!.cloneNode(true) as HTMLElement;
      const button = $<HTMLButtonElement>(li, '.dep');
      button.dataset.dep = String(j.dep);
      const isSelected =
        this.#selected === j.dep ||
        (this.#selected === null && current?.dep === j.dep);
      button.setAttribute('aria-pressed', String(isSelected));
      if (j.dep < now) button.classList.add('dep-past');
      // "Depart" and "Arrive" over the times; they also name the row in order.
      const timed = (label: string, t: number) => {
        const l = document.createElement('span');
        l.className = 'dep-label';
        l.textContent = label;
        const c = document.createElement('span');
        c.className = 'dep-clock';
        c.textContent = formatTime(t);
        return [l, ' ', c] as const;
      };
      $(li, '.dep-time').append(...timed('Depart', j.dep));
      $(li, '.dep-arr').append(sr(', '), ...timed('Arrive', j.arr));
      const mid = $<HTMLElement>(li, '.dep-mid');
      const walk = j.walkStart;
      const leaveAt = j.dep - (walk?.minutes ?? 0);
      const when =
        j.dep < now
          ? `left ${duration(now - j.dep)} ago`
          : walk
            ? leaveAt <= now
              ? 'leave now'
              : `leave in ${duration(leaveAt - now)}`
            : `in ${duration(j.dep - now)}`;
      const cs = changesOf(j);
      mid.innerHTML = [j.mode, ...cs.map((c) => c.mode)].map(modeIcon).join('');
      if (this.#usualDep === j.dep) {
        const tag = document.createElement('span');
        tag.className = 'dep-tag';
        tag.textContent = 'your usual';
        mid.append(tag);
      }
      const text = document.createElement('span');
      text.textContent =
        (walk ? `walk ${walk.minutes} min to ${walk.to}, then ` : '') +
        `${duration(j.arr - j.dep)}, ${cs.length ? `change at ${cs.map((c) => c.station).join(', ')}` : 'direct'}` +
        (j.platform ? `, platform ${j.platform}` : '') +
        (j.booking ? ', book ahead' : '') +
        (j.temporary ? ', changed timetable' : '');
      const note = document.createElement('span');
      note.className = 'dep-note';
      note.textContent = when;
      mid.prepend(sr(`, ${modeName(j.mode)}, `));
      mid.append(text, sr(', '), note);
      (i < lastLeft ? earlier : items).push(li);
    }
    if (!nowLine && shown.length) {
      nowLine = document.createElement('li');
      nowLine.className = 'dep-now-line';
      nowLine.dataset.nowLine = '';
      nowLine.textContent = `Now, ${formatTime(now)}`;
      items.push(nowLine);
    }
    ol.replaceChildren(...items);
    // A new trip starts folded.
    const key = `${this.#settings.from}|${this.#settings.home}`;
    if (key !== this.#earlierFor) {
      this.#earlierFor = key;
      this.#earlierOpen = false;
    }
    const toggle = $<HTMLButtonElement>(this, '[data-earlier]');
    const fold = $<HTMLOListElement>(this, '[data-earlier-list]');
    // Only in the page while open, so the first row is always one you can see.
    fold.replaceChildren(...(this.#earlierOpen ? earlier : []));
    toggle.hidden = earlier.length === 0;
    fold.hidden = !(this.#earlierOpen && earlier.length);
    toggle.setAttribute('aria-expanded', String(!fold.hidden));
    toggle.textContent = fold.hidden
      ? `Show ${earlier.length} earlier service${earlier.length === 1 ? '' : 's'}`
      : 'Hide earlier services';
    $<HTMLElement>(this, '[data-dep-panel]').hidden = shown.length === 0;

    const empty = $<HTMLElement>(this, '[data-empty]');
    empty.hidden = shown.length > 0;
    empty.textContent = this.#timetables.length
      ? `No services from ${this.#settings.from} to ${this.#settings.home} today.`
      : 'Timetables are loading.';
  }

  #renderActions(tripEst: Estimate | null, selected?: Journey, next?: Journey) {
    const text = $<HTMLAnchorElement>(this, '[data-text]');
    const send = $<HTMLButtonElement>(this, '[data-send]');
    const share = $<HTMLButtonElement>(this, '[data-share]');
    const onboard = $<HTMLButtonElement>(this, '[data-onboard]');
    const depart = $<HTMLButtonElement>(this, '[data-depart]');
    for (const el of [text, send, share, onboard]) el.hidden = true;
    this.#preview = null;
    // Before a trip, the little share button sends the service on show.
    const offerShare = (j: Journey | undefined) => {
      if (!j) return;
      this.#preview = j;
      share.hidden = false;
    };
    depart.hidden = false;
    depart.className = 'act act--main';
    depart.disabled = !this.#timetables.length;

    const offerOnboard = (j: Journey | undefined, main: boolean) => {
      if (!j) return;
      onboard.hidden = false;
      onboard.dataset.dep = String(j.dep);
      onboard.textContent = `I'm on the ${formatTime(j.dep)}`;
      onboard.className = main ? 'act act--main' : 'act act--quiet';
    };

    if (selected) {
      offerOnboard(selected, true);
      offerShare(selected);
      depart.className = 'act act--quiet';
      return;
    }
    if (this.#current && tripEst) {
      depart.hidden = true;
      const { trip, est } = this.#current;
      const href = this.#settings.contactTel
        ? smsHref(
            this.#settings.contactTel,
            this.#settings.includeLink
              ? `${textMessage(
                  trip.home,
                  est,
                  trip.onboard,
                  this.#settings.message,
                  this.#settings.contactName
                )}\n${tripUrl(document.baseURI, toShared(trip, est, this.#settings.name))}`
              : textMessage(
                  trip.home,
                  est,
                  trip.onboard,
                  this.#settings.message,
                  this.#settings.contactName
                )
          )
        : null;
      if (href) {
        text.href = href;
        text.innerHTML = icons.message;
        // Visible text and spoken name are the same, for voice control.
        text.append(
          `Text ${this.#settings.contactName || 'them'}: ETA ${formatTime(est.eta)}`
        );
        text.hidden = false;
        share.hidden = false;
      } else {
        send.hidden = false;
        send.innerHTML = icons.share;
        send.append(`Send my ETA ${formatTime(est.eta)}`);
      }
      return;
    }
    offerOnboard(next, false);
    offerShare(next);
  }

  #renderShared(clock: Clock) {
    const card = $<HTMLElement>(this, '[data-shared]');
    const s = this.#shared;
    const day = s && this.#tripDay(s.date, clock);
    if (!s || !day) {
      if (s) {
        this.#shared = null;
        saveShared(null);
      }
      card.hidden = true;
      return;
    }
    // Recalculate from this phone's own timetables; fall back to the sender's ETA.
    const journey = this.#journeys(s.from, s.to, day.clock).find(
      (j) => j.dep === s.dep
    );
    const delay = journey
      ? Math.max(0, s.boardedAt - journey.dep)
      : Math.max(0, s.boardedAt - s.dep);
    const eta = journey ? journey.arr + delay : s.eta;
    const who = s.name ?? 'They';
    $(this, '[data-shared-title]').textContent = s.name
      ? `${s.name}'s trip`
      : 'Shared trip';
    $(this, '[data-shared-eta]').textContent = formatTime(eta);
    $(this, '[data-shared-place]').textContent = `at ${s.to} station`;
    const left = Math.round(eta - day.now);
    $(this, '[data-shared-countdown]').textContent =
      left > 0
        ? `in ${duration(left)}`
        : left > -30
          ? 'should be there by now'
          : 'arrived';
    $(this, '[data-shared-detail]').textContent =
      `${who} pressed "departing now" at ${formatTime(s.boardedAt)} on the ${formatTime(s.dep)} from ${s.from}` +
      (delay > 0
        ? `, so it's taken to be running about ${duration(delay)} late`
        : ', on time') +
      (journey && changesInBrief(journey)
        ? `, ${changesInBrief(journey)}`
        : '') +
      '. All things being equal.' +
      (journey
        ? ''
        : " (This is their app's estimate; your timetables aren't loaded yet.)");
    card.hidden = false;
  }

  async #showOffline() {
    const banner = $<HTMLElement>(this, '[data-offline]');
    if (navigator.onLine) {
      banner.hidden = true;
      return;
    }
    const at = await loadSyncedAt();
    const n = this.#timetables.length;
    banner.textContent = n
      ? `Offline. Using the ${n} timetable${n === 1 ? '' : 's'} saved on this phone (last checked ${when(at)}).`
      : 'Offline, and no timetables are saved yet. Open the app once with a connection.';
    banner.hidden = false;
  }

  async #status(r: {
    timetables: Timetable[];
    downloaded: number;
    offline: boolean;
  }) {
    const n = r.timetables.length;
    const at = await loadSyncedAt();
    $(this, '[data-status]').textContent = r.offline
      ? `Offline: ${n} timetable${n === 1 ? '' : 's'} saved on this phone.`
      : `${n} timetable${n === 1 ? '' : 's'} on this phone` +
        (r.downloaded ? `, ${r.downloaded} just updated` : ', all up to date') +
        `. Checked ${when(at)}.`;
  }
}

function legsHtml(j: Journey, drawn = false): string {
  const cs = changesOf(j);
  const esc = (s: string) =>
    s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const parts: string[] = [];
  if (drawn) {
    return j.booking
      ? '<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>'
      : '';
  }
  if (j.platform)
    parts.push(`<span class="platform">Platform ${esc(j.platform)}</span>`);
  for (const c of cs) {
    parts.push(
      c.walkFrom
        ? `<span>walk ${c.walk} min from ${esc(c.walkFrom)} to ${esc(c.station)} for the ${formatTime(c.dep)} ${esc(modeName(c.mode))}</span>`
        : `<span>change at ${esc(c.station)} for the ${formatTime(c.dep)} ${esc(modeName(c.mode))}</span>`
    );
  }
  if (j.booking) {
    parts.push(
      '<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>'
    );
  }
  return parts.join('');
}

function changeSentence(j: Journey, delayed = false): string {
  const cs = changesOf(j);
  if (!cs.length) return '';
  return (
    ` It's not direct: change ` +
    cs
      .map(
        (c) =>
          `at ${c.station} (due ${formatTime(c.arr)}) to the ${formatTime(c.dep)} ${modeName(c.mode)}${c.walkFrom ? ` (a ${c.walk} min walk from ${c.walkFrom})` : ''}`
      )
      .join(', then ') +
    (delayed
      ? `; we've assumed ${cs.length > 1 ? 'they wait' : 'it waits'} for you.`
      : '.')
  );
}

function temporarySentence(j: Journey): string {
  return j.temporary ? ` This uses a changed timetable: ${j.source}.` : '';
}

/** "16:45:12" in Melbourne. */
function clockTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-AU', {
    timeZone: 'Australia/Melbourne',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
}

function when(iso: string | undefined): string {
  if (!iso) return 'never';
  return new Date(iso).toLocaleString('en-AU', {
    timeZone: 'Australia/Melbourne',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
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
