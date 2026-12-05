import{r as e,t}from"./index-D6C0SZEV.js";import{a as n,b as r,c as i,i as a,l as o,n as s,p as c,s as l}from"./favourites-BVRpKo3T.js";var u=`<main class="settings" id="main">
  <a href="/" class="back" data-back></a>
  <h1>Settings</h1>
  <p class="lede">Saved on this phone only. Nothing here is sent anywhere.</p>

  <form data-form class="form" novalidate>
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
          <span>Your ETA: "Leaving now 🚆 ETA Wendouree 19:22"</span>
        </label>
        <label class="check">
          <input type="radio" name="message" value="pickup" />
          <span
            >A pick-up time: "Hi Mum, please pick me up at Wendouree station at
            19:22"</span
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
  </form>

  <p class="saved" data-saved role="status"></p>
</main>
`,d=`:host {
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
`,f=class extends e{static tagName=`settings-page`;constructor(){super(u,d)}init(){let e=this.querySelector(`[data-back]`);e.innerHTML=t.back,e.append(`Back`);let n=this.querySelector(`[data-form]`),i=c();n.contactName.value=i.contactName??``,n.contactTel.value=i.contactTel??``,n.firstName.value=i.name??``,n.includeLink.checked=!!i.includeLink,n.querySelector(`input[name="message"][value="${i.message??`eta`}"]`).checked=!0,n.alarm.checked=i.alarm!==!1,n.alarmMinutes.value=String(i.alarmMinutes??3),this.querySelector(`[data-pick-contact]`).hidden=!o(),this.#r(),this.#t(),n.addEventListener(`change`,()=>this.#e()),this.delegate(`click`,`[data-fav-remove]`,(e,t)=>{let n=c(),i=a(n.favourites,Number(t.dataset.i));r({...n,favourites:i}),this.#t(),this.querySelector(`[data-saved]`).textContent=`Removed.`,this.querySelector(`input[name="opening"]:checked`)?.focus()}),n.addEventListener(`input`,()=>this.#r()),this.delegate(`click`,`[data-pick-contact]`,async()=>{try{let e=await l();if(!e)return;n.contactName.value=e.name,n.contactTel.value=e.tel,this.#e()}catch{}})}#e(){let e=this.querySelector(`[data-form]`),t=e.contactTel.value.trim().slice(0,20),a=!t||i(t)!==null;e.contactTel.setAttribute(`aria-invalid`,String(!a)),this.querySelector(`[data-tel-error]`).hidden=a;let o=e.firstName.value.trim().slice(0,30),s=e.contactName.value.trim().slice(0,30),l=c(),u={from:l.from,home:l.home,...o?{name:o}:{},...s?{contactName:s}:{},...t&&a?{contactTel:t}:{},...e.includeLink.checked?{includeLink:!0}:{},...this.#n()===`pickup`?{message:`pickup`}:{},...e.alarm.checked?{}:{alarm:!1},...e.alarmMinutes.value===`3`?{}:{alarmMinutes:Number(e.alarmMinutes.value)}},d=this.querySelector(`input[name="opening"]:checked`)?.value,f=n(l.favourites,d&&d!==`usual`?Number(d):null);r({...u,...f.length?{favourites:f}:{}}),this.querySelector(`[data-saved]`).textContent=`Saved.`,this.#r()}#t(){let e=s(c().favourites);this.querySelector(`[data-fav-choice]`).hidden=e.length===0;let t=e.map((e,t)=>{let n=document.createElement(`div`);n.className=`fav-row`;let r=document.createElement(`label`);r.className=`check`;let i=document.createElement(`input`);i.type=`radio`,i.name=`opening`,i.value=String(t),i.checked=!!e.default;let a=document.createElement(`span`);a.textContent=`${e.from} to ${e.to}`,r.append(i,a);let o=document.createElement(`button`);return o.type=`button`,o.className=`button button--quiet`,o.dataset.favRemove=``,o.dataset.i=String(t),o.textContent=`Remove`,o.setAttribute(`aria-label`,`Remove ${e.from} to ${e.to}`),n.append(r,o),n});this.querySelector(`[data-fav-rows]`).replaceChildren(...t),this.querySelector(`input[name="opening"][value="usual"]`).checked=!e.some(e=>e.default)}#n(){return this.querySelector(`input[name="message"]:checked`)?.value===`pickup`?`pickup`:`eta`}#r(){let e=this.querySelector(`[data-form]`),t=c().home;this.querySelector(`[data-example]`).textContent=(this.#n()===`pickup`?`${e.contactName.value.trim()?`Hi ${e.contactName.value.trim()}`:`Hi`}, please pick me up at ${t} station at 19:22 🚆`:`Leaving now 🚆 ETA ${t} 19:22`)+(e.includeLink.checked?`
https://…/vline-arrivals/?trip=1…`:``)}};customElements.get(f.tagName)||customElements.define(f.tagName,f);export{f as SettingsPage};