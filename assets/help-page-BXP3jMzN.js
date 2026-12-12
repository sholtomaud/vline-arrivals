import{C as e,V as t,t as n,w as r}from"./index-CEmVK4FS.js";var i=`<main class="page" id="main">
  <a href="/settings" class="back" data-back></a>
  <h1>Help</h1>
  <p class="lede">
    Arrivals works best saved to your home screen: it opens full screen like an
    app, and keeps working with no signal. It takes about 30 seconds, and
    there's nothing to download from an app store.
  </p>

  <h2>Where it works</h2>
  <p class="help">
    Train times for these networks so far. More are being added; if yours isn't
    here, <a data-ask target="_blank" rel="noopener">ask for it</a>.
  </p>
  <ul class="facts" aria-label="Where it works" data-coverage></ul>

  <h2>Put it on your home screen</h2>
  <p class="help">
    Open this site in your phone's browser first:
    <strong data-site>sholtomaud.github.io/vline-arrivals</strong>. Then follow
    the steps for your phone.
  </p>

  <details class="platform" data-platform="ios">
    <summary>iPhone and iPad</summary>
    <h3>Safari</h3>
    <ol class="steps">
      <li>
        Tap the <strong>Share</strong> button
        <span class="glyph" data-glyph="share"></span>, at the bottom of the
        screen (on iPad, at the top).
      </li>
      <li>
        Scroll down the list and tap <strong>Add to Home Screen</strong>. If you
        don't see it, tap <strong>Edit Actions</strong> at the end of the list
        and add it.
      </li>
      <li>
        Leave the name as <strong>Arrivals</strong> and tap
        <strong>Add</strong>.
      </li>
      <li>Open Arrivals from the new icon on your home screen.</li>
    </ol>
    <h3>Chrome, Edge or Firefox</h3>
    <ol class="steps">
      <li>
        Tap the <strong>Share</strong> button
        <span class="glyph" data-glyph="share"></span> (in Chrome and Edge,
        beside the address; in Firefox, in the menu
        <span class="glyph" data-glyph="menu"></span>).
      </li>
      <li>
        Tap <strong>Add to Home Screen</strong>, then <strong>Add</strong>.
      </li>
    </ol>
    <p class="note">
      This needs iOS 16.4 or later. On an iPhone, the stop alarm's notification
      only works when Arrivals is opened from the home screen.
    </p>
  </details>

  <details class="platform" data-platform="android">
    <summary>Android phones</summary>
    <h3>Chrome</h3>
    <ol class="steps">
      <li>
        Tap <strong>Install app</strong> at the top of Arrivals if it shows.
        Otherwise tap the menu <span class="glyph" data-glyph="more"></span>
        at the top right.
      </li>
      <li>
        Tap <strong>Add to home screen</strong> (or
        <strong>Install app</strong>), then <strong>Install</strong>.
      </li>
      <li>
        Arrivals appears with your other apps. Touch and hold its icon for an
        <strong>I'm departing now</strong> shortcut.
      </li>
    </ol>
    <h3>Samsung Internet</h3>
    <ol class="steps">
      <li>
        Tap the menu <span class="glyph" data-glyph="menu"></span> at the bottom
        right.
      </li>
      <li>
        Tap <strong>Add page to</strong>, then <strong>Home screen</strong>.
      </li>
    </ol>
    <h3>Firefox or Edge</h3>
    <ol class="steps">
      <li>
        Tap the menu (<span class="glyph" data-glyph="more"></span> in Firefox,
        <span class="glyph" data-glyph="dots"></span> in Edge).
      </li>
      <li>
        Tap <strong>Add app to Home screen</strong> (Firefox) or
        <strong>Add to phone</strong> (Edge).
      </li>
    </ol>
  </details>

  <details class="platform" data-platform="desktop">
    <summary>Computers</summary>
    <p class="help">
      In Chrome or Edge, click the install icon at the right of the address bar,
      or <strong>Install app</strong> in the header. In Safari on a Mac, choose
      <strong>File › Add to Dock</strong>.
    </p>
  </details>

  <h2>Using it offline</h2>
  <ul class="facts">
    <li>
      Open Arrivals once with a signal. It saves itself and your region's
      timetables on the phone.
    </li>
    <li>
      After that it opens and works out ETAs with no signal at all (in a
      cutting, a tunnel, or flight mode), and says when it's using saved
      timetables.
    </li>
    <li>
      With a signal it checks for new timetables (they're updated weekly). A new
      version of the app itself shows the next time you open it.
    </li>
  </ul>

  <h2>Getting started</h2>
  <ol class="steps">
    <li>
      Pick where you're leaving <strong>From</strong> and going
      <strong>To</strong>.
    </li>
    <li>
      As the train pulls out, tap <strong>Departing now</strong> (or
      <strong>I'm on the 17:38</strong>).
    </li>
    <li>
      In <a href="/settings">Settings</a>, add who to text: then one tap sends
      them your ETA.
    </li>
    <li>
      On the train, tap <strong>Follow by GPS</strong> for live delays and a
      wake-up alarm before your stop.
    </li>
  </ol>

  <h2>Is it safe?</h2>
  <p class="help">
    What Arrivals keeps, what it can and can't do on your phone, and how it's
    checked: <a href="/security">App security</a>
  </p>
</main>
`,a=`:host {
  display: block;
}
:host .page {
  max-width: 34rem;
  margin: 0 auto;
  padding: 0.5rem max(1rem, env(safe-area-inset-right)) 3rem
    max(1rem, env(safe-area-inset-left));
}
:host .back {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 2.75rem;
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;
}
:host .back .icon {
  width: 20px;
  height: 20px;
}
:host h1 {
  margin: 0.25rem 0 0;
  font: 600 2rem/1.1 var(--font-board);
}
:host h2 {
  margin: 1.75rem 0 0.25rem;
  font: 600 1.35rem/1.2 var(--font-board);
}
:host h3 {
  margin: 1rem 0 0.25rem;
  font: 600 1.1rem/1.2 var(--font-ui);
}
:host .lede,
:host .help,
:host .note {
  margin: 0.25rem 0 0.75rem;
  color: var(--ink-soft);
  max-width: 60ch;
}
:host .note {
  font-size: 0.95rem;
}
:host .platform {
  margin: 0.5rem 0;
  padding: 0 1rem;
  border: 1.5px solid var(--rule);
  border-radius: 0.75rem;
  background: var(--sheet);
}
:host .platform[open] {
  padding-bottom: 0.75rem;
}
:host summary {
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  font: 600 1.15rem/1.2 var(--font-board);
  cursor: pointer;
}
:host .steps,
:host .facts {
  margin: 0.25rem 0 0.5rem;
  padding-left: 1.4rem;
  line-height: 1.5;
}
:host .steps li,
:host .facts li {
  margin: 0.35rem 0;
}
:host .glyph {
  display: inline-grid;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;
  vertical-align: middle;
  color: var(--line);
  border: 1.5px solid var(--rule);
  border-radius: 0.4rem;
  background: var(--paper);
}
:host .glyph .icon {
  width: 1.1rem;
  height: 1.1rem;
}
:host a {
  color: var(--line);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
@media (prefers-color-scheme: dark) {
  :host .glyph,
  :host a {
    color: var(--on-line-soft);
  }
}
`,o={share:{svg:n.share,label:`Share`},more:{svg:`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>`,label:`three dots, upright`},dots:{svg:`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>`,label:`three dots`},menu:{svg:`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,label:`three lines`}};function s(e){return/iPhone|iPad|iPod/.test(e)?`ios`:/Android/.test(e)?`android`:`desktop`}var c=class extends t{static tagName=`help-page`;constructor(){super(i,a)}init(){let t=this.querySelector(`[data-back]`);t.innerHTML=n.back,t.append(`Settings`),this.querySelector(`[data-coverage]`).replaceChildren(...e.map(e=>{let t=document.createElement(`li`),n=document.createElement(`strong`);return n.textContent=e.name,t.append(n,`: ${e.network}`),t})),this.querySelector(`[data-ask]`).href=r(),this.querySelector(`[data-site]`).textContent=(location.host+document.baseURI.replace(location.origin,``)).replace(/\/$/,``);for(let e of this.querySelectorAll(`[data-glyph]`)){let t=o[e.dataset.glyph??``];if(!t)continue;e.innerHTML=t.svg;let n=document.createElement(`span`);n.className=`sr-only`,n.textContent=` (${t.label})`,e.append(n)}let i=s(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent)?`iPad`:navigator.userAgent);for(let e of this.querySelectorAll(`details[data-platform]`))e.open=e.dataset.platform===i}};customElements.get(c.tagName)||customElements.define(c.tagName,c);export{c as HelpPage,s as platformOf};