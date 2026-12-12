import{C as e,D as t,E as n,V as r,_ as i,c as a,i as o,r as s,t as c,u as l,w as u}from"./index-CEmVK4FS.js";import{f as d,i as f,l as p,m,p as h,r as g,s as _,t as v,u as y}from"./location-help-2JXviYXD.js";var b=`<main class="settings" id="main">
  <a href="/" class="back" data-back></a>
  <h1>Settings</h1>
  <p class="lede">Saved on this phone only. Nothing here is sent anywhere.</p>
  <nav class="more" aria-label="Help and security">
    <a href="/help">Help: install on your phone</a>
    <a href="/security">App security</a>
  </nav>

  <form data-form class="form" novalidate>
    <section aria-labelledby="region-heading">
      <h2 id="region-heading">Region</h2>
      <label class="field">
        <span>Trains in</span>
        <select name="region" data-region></select>
      </label>
      <button type="button" class="button button--quiet" data-locate>
        Use my location
      </button>
      <p class="help" data-locate-status role="status"></p>
      <p class="help">
        Your location stays on this phone.
        <a data-add-region target="_blank" rel="noopener"
          >Ask for another region</a
        >
        (opens GitHub).
      </p>
    </section>

    <section aria-labelledby="fav-heading">
      <h2 id="fav-heading">Favourite trips</h2>
      <p class="help" data-fav-help>
        Tap <strong>Favourite</strong> under From and To to keep up to three
        trips one tap away.
      </p>
      <fieldset class="choice" data-fav-choice>
        <legend>Open the app on</legend>
        <label class="check">
          <input type="radio" name="opening" value="usual" />
          <span>Your usual trip for the time of day</span>
        </label>
        <div data-fav-rows></div>
      </fieldset>
    </section>

    <section aria-labelledby="text-heading">
      <h2 id="text-heading">Who to text when you leave</h2>
      <p class="help">
        The text button opens Messages with your ETA ready; you tap Send.
      </p>
      <div class="row">
        <label class="field">
          <span>Name</span>
          <input name="contactName" autocomplete="off" maxlength="30" />
        </label>
        <label class="field">
          <span>Mobile number</span>
          <input
            name="contactTel"
            type="tel"
            inputmode="tel"
            autocomplete="off"
            maxlength="20"
            aria-describedby="tel-error"
          />
        </label>
      </div>
      <p class="error" id="tel-error" data-tel-error hidden>
        That doesn't look like a phone number.
      </p>
      <button type="button" data-pick-contact class="button" hidden>
        Choose from contacts
      </button>
    </section>

    <section aria-labelledby="message-heading">
      <h2 id="message-heading">What you send</h2>
      <fieldset class="choice">
        <legend class="sr-only">Message</legend>
        <label class="check">
          <input type="radio" name="message" value="eta" />
          <span
            >Your ETA: "Leaving now 🚆 ETA
            <span data-example-home>Wendouree</span> 19:22"</span
          >
        </label>
        <label class="check">
          <input type="radio" name="message" value="pickup" />
          <span
            >A pick-up time: "Hi Mum, please pick me up at
            <span data-example-home>Wendouree</span> station at 19:22"</span
          >
        </label>
      </fieldset>
      <p class="example" data-example></p>
      <label class="check">
        <input type="checkbox" name="includeLink" />
        <span>Add a live link, so they can follow the trip in this app</span>
      </label>
      <label class="field">
        <span>Your first name, used with the live link</span>
        <input name="firstName" autocomplete="given-name" maxlength="30" />
      </label>
    </section>
    <section aria-labelledby="train-heading">
      <h2 id="train-heading">On the train</h2>
      <p class="help">
        Tap <strong>Follow by GPS</strong> during a trip to see the real delay
        from where you are. Keep the app open: phones don't let web apps use
        location in the background.
      </p>
      <label class="check">
        <input type="checkbox" name="alarm" />
        <span>Alarm before my stop (vibrate, sound and a notification)</span>
      </label>
      <label class="field field--narrow">
        <span>How long before</span>
        <select name="alarmMinutes">
          <option value="2">2 minutes</option>
          <option value="3">3 minutes</option>
          <option value="5">5 minutes</option>
          <option value="8">8 minutes</option>
        </select>
      </label>
    </section>

    <section aria-labelledby="networks-heading" data-networks>
      <h2 id="networks-heading">Networks</h2>
      <div data-pack-list></div>
    </section>
  </form>

  <p class="saved" data-saved role="status"></p>
</main>
`,x=`:host {
  display: block;
}
:host .settings {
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
:host .help a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
:host .lede,
:host .help {
  margin: 0.25rem 0 0.75rem;
  color: var(--ink-soft);
  max-width: 60ch;
}
:host .row {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 0.6rem;
}
:host .field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.9rem;
  color: var(--ink-soft);
  margin-bottom: 0.75rem;
}
:host .field input {
  font: 500 1.05rem/1.3 var(--font-ui);
  color: var(--ink);
  background: var(--sheet);
  border: 1.5px solid var(--rule);
  border-radius: var(--radius);
  padding: 0.6rem 0.7rem;
  min-height: 3rem;
}
:host .field input:focus {
  border-color: var(--line);
}
:host .field input[aria-invalid='true'] {
  border-color: #b3261e;
}
:host .error {
  margin: -0.4rem 0 0.75rem;
  color: #b3261e;
  font-size: 0.9rem;
}
@media (prefers-color-scheme: dark) {
  :host .error {
    color: #ffb4ab;
  }
}
:host .check {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  min-height: 2.75rem;
  margin-bottom: 0.75rem;
  cursor: pointer;
}
:host .check input {
  width: 1.4rem;
  height: 1.4rem;
  margin: 0.1rem 0 0;
  accent-color: var(--line);
  flex: none;
}
:host .example {
  margin: 0.25rem 0 0.75rem;
  padding: 0.75rem 0.9rem;
  background: var(--sheet);
  border: 1px solid var(--rule);
  border-radius: 14px 14px 14px 4px;
  max-width: 24rem;
  white-space: pre-line;
  word-break: break-word;
}
:host .button {
  min-height: 3rem;
  padding: 0.6rem 1rem;
  font: 600 1.1rem/1 var(--font-board);
  color: var(--ink);
  background: var(--sheet);
  border: 2px solid var(--line);
  border-radius: 12px;
  cursor: pointer;
}
:host .saved {
  min-height: 1.5rem;
  color: var(--ink-soft);
  font-size: 0.9rem;
}
:host .row .field {
  min-width: 0;
}
:host .field input {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

:host .field select {
  font: 500 1.05rem/1.3 var(--font-ui);
  color: var(--ink);
  background: var(--sheet);
  border: 1.5px solid var(--rule);
  border-radius: var(--radius);
  padding: 0.6rem 0.7rem;
  min-height: 3rem;
}
:host .field--narrow {
  max-width: 14rem;
}

:host .choice {
  border: 0;
  padding: 0;
  margin: 0 0 0.25rem;
}
:host .sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
}
:host .fav-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}
:host .fav-row .check {
  margin-bottom: 0;
}
:host .fav-row + .fav-row,
:host .check + [data-fav-rows] {
  margin-top: 0.25rem;
}
:host .button--quiet {
  min-height: 2.75rem;
  font-size: 1rem;
  border-width: 1.5px;
  border-color: var(--rule);
}
:host [data-fav-choice][hidden] {
  display: none;
}
:host [data-fav-choice] legend {
  font-weight: 600;
  margin-bottom: 0.5rem;
  padding: 0;
}

:host .more {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.5rem 0 0.25rem;
}
:host .more a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 0.9rem;
  color: var(--line);
  font-weight: 600;
  text-decoration: none;
  border: 1.5px solid var(--rule);
  border-radius: 999px;
}
@media (prefers-color-scheme: dark) {
  :host .more a {
    color: var(--on-line-soft);
  }
}
`,S=class extends r{static tagName=`settings-page`;constructor(){super(b,x)}init(){let e=this.querySelector(`[data-back]`);e.innerHTML=c.back,e.append(`Back`);let t=this.querySelector(`[data-form]`),n=l();t.contactName.value=n.contactName??``,t.contactTel.value=n.contactTel??``,t.firstName.value=n.name??``,t.includeLink.checked=!!n.includeLink,t.querySelector(`input[name="message"][value="${n.message??`eta`}"]`).checked=!0,t.alarm.checked=n.alarm!==!1,this.#t(t),this.#r(),this.#n(),t.alarmMinutes.value=String(n.alarmMinutes??3),this.querySelector(`[data-pick-contact]`).hidden=!m(),this.#o(),this.#i(),t.addEventListener(`change`,()=>this.#e()),this.delegate(`click`,`[data-fav-remove]`,(e,t)=>{let n=l(),r=p(n.favourites,Number(t.dataset.i));i({...n,favourites:r}),this.#i(),this.querySelector(`[data-saved]`).textContent=`Removed.`,this.querySelector(`input[name="opening"]:checked`)?.focus()}),t.addEventListener(`input`,()=>this.#o()),this.delegate(`click`,`[data-pick-contact]`,async()=>{try{let e=await d();if(!e)return;t.contactName.value=e.name,t.contactTel.value=e.tel,this.#e()}catch{}})}#e(){let e=this.querySelector(`[data-form]`),t=e.contactTel.value.trim().slice(0,20),n=!t||h(t)!==null;e.contactTel.setAttribute(`aria-invalid`,String(!n)),this.querySelector(`[data-tel-error]`).hidden=n;let r=e.firstName.value.trim().slice(0,30),a=e.contactName.value.trim().slice(0,30),o=l(),s={from:o.from,home:o.home,...r?{name:r}:{},...a?{contactName:a}:{},...t&&n?{contactTel:t}:{},...e.includeLink.checked?{includeLink:!0}:{},...this.#a()===`pickup`?{message:`pickup`}:{},...e.alarm.checked?{}:{alarm:!1},...e.alarmMinutes.value===`3`?{}:{alarmMinutes:Number(e.alarmMinutes.value)}},c=this.querySelector(`input[name="opening"]:checked`)?.value,u=y(o.favourites,c&&c!==`usual`?Number(c):null);i({...s,...u.length?{favourites:u}:{},...o.metro?{metro:o.metro}:{},...o.region?{region:o.region}:{},...o.trips?{trips:o.trips}:{},...o.metroStations?{metroStations:o.metroStations}:{},...o.packModes?{packModes:o.packModes}:{},...o.packStations?{packStations:o.packStations}:{}}),this.querySelector(`[data-saved]`).textContent=`Saved.`,this.#o()}#t(r){let i=r.region;i.replaceChildren(...t(e,e=>`${e.name} (${e.network})`)),i.value=s().id,this.querySelector(`[data-add-region]`).href=u();let a=this.querySelector(`[data-locate-status]`);this.#n();let c=(e,t)=>{let n=o(e);i.value=n.id,this.#n(),a.textContent=`${t}${n.name}.`,this.#r()};i.addEventListener(`change`,e=>{e.stopPropagation(),c(i.value,`Now showing `)});let l=this.querySelector(`[data-locate]`);l.hidden=!(`geolocation`in navigator),l.addEventListener(`click`,()=>{a.textContent=`Finding where you are…`,navigator.geolocation.getCurrentPosition(({coords:t})=>{let r=n(e,t.latitude,t.longitude);r?c(r.id,`You're in `):a.textContent=`No region covers where you are yet. Ask for it below.`},e=>{a.textContent=e.code===e.PERMISSION_DENIED?`${v(navigator.userAgent)} Or choose your region from the list.`:`Couldn't get your location. Choose your region from the list.`},{maximumAge:0,timeout:15e3})})}#n(){let e=s().packs??{},t=this.querySelector(`[data-networks]`);t.hidden=Object.keys(e).length===0;let n=l(),r=Object.entries(e).map(([e,t])=>{let r=document.createElement(`fieldset`);r.className=`choice`;let a=`pack-help-${e}`;r.setAttribute(`aria-describedby`,a);let o=document.createElement(`legend`);o.textContent=t.title;let s=document.createElement(`p`);s.className=`help`,s.id=a,s.textContent=`For trips that start or end on ${t.plural}. A ${t.noun} line is added when you pick one of its stops.`,r.append(o,s);let c=g(n,e);for(let[t,n]of[[`lines`,`Only the lines my trips use`],[`all`,`All lines`],[`off`,`Off`]]){let a=document.createElement(`label`);a.className=`check`;let o=document.createElement(`input`);o.type=`radio`,o.name=`pack-${e}`,o.value=t,o.checked=c===t,o.addEventListener(`change`,n=>{n.stopPropagation(),i(f(l(),e,t)),this.querySelector(`[data-saved]`).textContent=`Saved.`});let s=document.createElement(`span`);if(s.textContent=n,t===`all`){let t=document.createElement(`span`);t.dataset.packSize=e,s.append(t)}a.append(o,s),r.append(a)}return r});this.querySelector(`[data-pack-list]`).replaceChildren(...r),a().then(({packs:e})=>{for(let t of this.querySelectorAll(`[data-pack-size]`)){let n=e[t.dataset.packSize??``]?.bytes;t.textContent=n?` (about ${(n/1e6).toFixed(1)} MB)`:``}})}#r(){let e=l().home||s().trip?.to||`your station`;for(let t of this.querySelectorAll(`[data-example-home]`))t.textContent=e}#i(){let e=_(l().favourites);this.querySelector(`[data-fav-choice]`).hidden=e.length===0;let t=e.map((e,t)=>{let n=document.createElement(`div`);n.className=`fav-row`;let r=document.createElement(`label`);r.className=`check`;let i=document.createElement(`input`);i.type=`radio`,i.name=`opening`,i.value=String(t),i.checked=!!e.default;let a=document.createElement(`span`);a.textContent=`${e.from} to ${e.to}`,r.append(i,a);let o=document.createElement(`button`);return o.type=`button`,o.className=`button button--quiet`,o.dataset.favRemove=``,o.dataset.i=String(t),o.textContent=`Remove`,o.setAttribute(`aria-label`,`Remove ${e.from} to ${e.to}`),n.append(r,o),n});this.querySelector(`[data-fav-rows]`).replaceChildren(...t),this.querySelector(`input[name="opening"][value="usual"]`).checked=!e.some(e=>e.default)}#a(){return this.querySelector(`input[name="message"]:checked`)?.value===`pickup`?`pickup`:`eta`}#o(){let e=this.querySelector(`[data-form]`),t=l().home;this.querySelector(`[data-example]`).textContent=(this.#a()===`pickup`?`${e.contactName.value.trim()?`Hi ${e.contactName.value.trim()}`:`Hi`}, please pick me up at ${t} station at 19:22 🚆`:`Leaving now 🚆 ETA ${t} 19:22`)+(e.includeLink.checked?`
https://…/vline-arrivals/?trip=1…`:``)}};customElements.get(S.tagName)||customElements.define(S.tagName,S);export{S as SettingsPage};