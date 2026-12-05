import{n as e,r as t,t as n}from"./index-Dw0_MmOT.js";import{a as r,i,l as a,n as o,r as s,s as c,t as l,u}from"./eta-service-B_kfsSpL.js";import{a as d,c as f,d as p,f as m,h,i as g,l as _,m as v,o as y,p as b,s as x,u as S}from"./text-message-B2-6K9QR.js";import{StationPicker as C}from"./station-picker-BfcgZJIW.js";var w=/^-?\d{1,4}$/,T=/^\d{4}-\d{2}-\d{2}$/;function E(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function D(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!T.test(r??``)||![i,a,o].every(e=>w.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function O(e,t,n,r){let a=n.journey,o=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=l(a),u=c?` (${c})`:``;return`🚆 ${o} on the ${i(a.dep)} from ${e}${s}${u}. ETA ${t} ${i(n.eta)}, all things being equal.`}function k(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}var A=`<main class="home" id="main">
  <h1 class="sr-only">When you'll get home</h1>

  <p data-offline class="notice" role="status" hidden></p>

  <section
    data-shared
    class="board board--shared"
    hidden
    aria-labelledby="shared-title"
    aria-live="polite"
  >
    <h2 class="board-title" id="shared-title" data-shared-title>Shared trip</h2>
    <p class="board-time"><span data-shared-eta>--:--</span></p>
    <p class="board-where">
      <span data-shared-place></span> <span data-shared-countdown></span>
    </p>
    <p class="board-detail" data-shared-detail></p>
    <button type="button" data-shared-dismiss class="board-link">
      Dismiss
    </button>
  </section>

  <section class="trip" aria-label="Your trip">
    <station-picker data-label="From" data-name="from"></station-picker>
    <button
      type="button"
      class="swap"
      data-swap
      aria-label="Swap From and To"
    ></button>
    <station-picker data-label="To" data-name="home"></station-picker>
  </section>

  <section class="board" data-board aria-labelledby="board-title">
    <div class="board-head">
      <h2 class="board-title" id="board-title" data-board-title>
        Next service
      </h2>
      <p class="chip" data-chip hidden></p>
    </div>
    <p class="board-time" aria-live="polite"><span data-eta>--:--</span></p>
    <p class="board-where">
      <span data-eta-place></span> <span data-countdown></span>
    </p>
    <p class="board-legs" data-legs></p>
    <div class="board-foot">
      <a href="#how" class="board-link" data-how-link>How we worked this out</a>
      <button type="button" class="board-link" data-clear hidden>
        End trip
      </button>
    </div>
  </section>

  <section class="departures" aria-labelledby="dep-title">
    <h2 class="section-title" id="dep-title" data-dep-title>Departures</h2>
    <p class="hint" id="dep-hint">
      Tap a service to see when it gets you there.
    </p>
    <ol data-upcoming class="dep-list" aria-describedby="dep-hint"></ol>
    <p class="hint" data-empty hidden></p>
  </section>

  <details class="how" id="how" data-how>
    <summary>How we worked this out</summary>
    <p data-assumption></p>
  </details>

  <footer class="foot">
    <p data-status>Loading timetables…</p>
    <p>
      Timetables: Victoria's GTFS Schedule (Department of Transport and
      Planning,
      <a
        href="https://creativecommons.org/licenses/by/4.0/"
        target="_blank"
        rel="noopener"
        >CC BY 4.0</a
      >), checked weekly, with V/Line's PDF timetables as a fallback, kept on
      this phone for offline use. Estimates assume your service keeps its delay.
      Not affiliated with V/Line; check
      <a href="https://www.vline.com.au/" target="_blank" rel="noopener"
        >vline.com.au</a
      >
      for disruptions.
    </p>
  </footer>

  <div class="action-bar" role="region" aria-label="Actions">
    <p data-share-status class="share-status" role="status" hidden></p>
    <div class="actions">
      <a data-text class="act act--go" href="sms:" hidden></a>
      <button type="button" data-send class="act act--go" hidden></button>
      <button
        type="button"
        data-share
        class="act act--icon"
        hidden
        aria-label="Send with another app"
      ></button>
      <button type="button" data-onboard class="act act--quiet" hidden></button>
      <button type="button" data-depart class="act act--main">
        Departing now
      </button>
    </div>
  </div>
</main>

<template data-row>
  <li>
    <button type="button" class="dep" aria-pressed="false">
      <span class="dep-time"></span>
      <span class="dep-mid"></span>
      <span class="dep-arr"></span>
    </button>
  </li>
</template>
`,j=`:host {
  display: block;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
:host .home {
  max-width: 34rem;
  margin: 0 auto;
  padding: 0.75rem max(1rem, env(safe-area-inset-right)) 0
    max(1rem, env(safe-area-inset-left));
  padding-bottom: calc(9.5rem + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* Trip: From, swap, To. */
:host .trip {
  display: grid;
  grid-template-columns: 1fr 2.75rem 1fr;
  align-items: end;
  gap: 0.4rem;
}
:host .swap {
  width: 2.75rem;
  height: 3rem;
  border: 1.5px solid var(--rule);
  border-radius: var(--radius);
  background: var(--sheet);
  color: var(--line);
  display: grid;
  place-items: center;
  cursor: pointer;
}
:host .swap .icon {
  width: 22px;
  height: 22px;
}
@media (prefers-color-scheme: dark) {
  :host .swap {
    color: var(--on-line-soft);
  }
}

/* The board: the one bold element, like a platform display. */
:host .board {
  background: var(--line);
  color: var(--on-line);
  border-radius: 14px;
  padding: 1rem 1.1rem 0.85rem;
  --icon-cut: var(--line);
}
:host .board--shared {
  background: var(--line-deep);
  --icon-cut: var(--line-deep);
}
:host .board-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
}
:host .board-title {
  margin: 0;
  font: 500 1.2rem/1.2 var(--font-board);
  color: var(--on-line-soft);
}
:host .chip {
  margin: 0;
  flex: none;
  font: 600 1rem/1 var(--font-board);
  padding: 0.3rem 0.55rem;
  border-radius: 6px;
}
:host .chip--late {
  background: var(--amber);
  color: #241b00;
}
:host .chip--ontime {
  background: #ffffff;
  color: #0a7a3f;
}
:host .board-time {
  margin: 0.1rem 0 0;
  font: 600 clamp(4.2rem, 22vw, 5.6rem) / 1 var(--font-board);
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums;
}
:host .board-where {
  margin: 0.15rem 0 0;
  font: 500 1.35rem/1.25 var(--font-board);
}
:host .board-legs {
  margin: 0.5rem 0 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem 0.5rem;
  font-size: 0.95rem;
  color: var(--on-line-soft);
}
:host .board-legs:empty {
  display: none;
}
:host .board-legs .icon,
:host .dep-mid .icon {
  width: 20px;
  height: 20px;
  flex: none;
}
:host .board-detail {
  margin: 0.5rem 0 0;
  font-size: 0.95rem;
  color: var(--on-line-soft);
}
:host .board-foot {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.6rem;
}
:host .board-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  font: inherit;
  font-size: 0.95rem;
  color: var(--on-line);
  background: none;
  border: 0;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
:host .board :focus-visible {
  outline-color: #ffffff;
}

/* Departures: a timetable board, one row per service. */
:host .section-title {
  margin: 0;
  font: 600 1.35rem/1.2 var(--font-board);
}
:host .hint {
  margin: 0.15rem 0 0.4rem;
  font-size: 0.9rem;
  color: var(--ink-soft);
}
:host .dep-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border-top: 2px solid var(--ink);
}
:host .dep {
  width: 100%;
  display: grid;
  grid-template-columns: 4.1rem 1fr auto;
  align-items: center;
  gap: 0.6rem;
  min-height: 3.5rem;
  padding: 0.5rem 0.35rem;
  font: inherit;
  text-align: left;
  color: var(--ink);
  background: none;
  border: 0;
  border-bottom: 1px solid var(--rule);
  cursor: pointer;
  --icon-cut: var(--paper);
}
:host .dep[aria-pressed='true'] {
  background: var(--line);
  color: var(--on-line);
  --icon-cut: var(--line);
}
:host .dep-time,
:host .dep-arr {
  font: 600 1.6rem/1 var(--font-board);
  font-variant-numeric: tabular-nums;
}
:host .dep-arr {
  text-align: right;
}
:host .dep-mid {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.2rem 0.4rem;
  font-size: 0.92rem;
  color: inherit;
  min-width: 0;
}
:host .dep-past .dep-time,
:host .dep-past .dep-mid {
  opacity: 0.78;
}
:host .dep-note {
  width: 100%;
}

/* How we worked this out, and the footer: there if wanted, out of the way. */
:host .how {
  border-top: 1px solid var(--rule);
  padding-top: 0.4rem;
}
:host .how summary {
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  font-weight: 600;
  cursor: pointer;
}
:host .how p {
  margin: 0.25rem 0 0.75rem;
  max-width: 65ch;
}
:host .foot {
  font-size: 0.85rem;
  color: var(--ink-soft);
}
:host .foot p {
  margin: 0 0 0.5rem;
  max-width: 70ch;
}
:host .foot a {
  color: inherit;
}
:host .notice {
  margin: 0;
  padding: 0.6rem 0.8rem;
  border-left: 4px solid var(--amber);
  background: var(--sheet);
  font-size: 0.95rem;
}

/* Actions: thumb reach, above the iPhone home indicator. */
:host .action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  padding: 0.6rem max(1rem, env(safe-area-inset-right))
    calc(0.6rem + env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
  background: var(--paper);
  border-top: 1px solid var(--rule);
}
:host .actions {
  max-width: 32rem;
  margin: 0 auto;
  display: flex;
  gap: 0.5rem;
}
:host .act {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-height: 3.4rem;
  padding: 0.6rem 0.8rem;
  font: 600 1.25rem/1.1 var(--font-board);
  border-radius: 12px;
  border: 2px solid transparent;
  text-decoration: none;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
:host .act[hidden] {
  display: none;
}
:host .act .icon {
  width: 22px;
  height: 22px;
  --icon-cut: currentColor;
}
:host .act--main {
  background: var(--line);
  color: var(--on-line);
}
:host .act--go {
  background: var(--go);
  color: #ffffff;
  flex: 2;
}
@media (prefers-color-scheme: dark) {
  :host .act--go {
    background: #0a7a3f;
  }
}
:host .act--quiet {
  background: var(--sheet);
  color: var(--ink);
  border-color: var(--line);
}
:host .act--icon {
  flex: 0 0 3.4rem;
  padding: 0;
  background: var(--sheet);
  color: var(--ink);
  border-color: var(--rule);
}
:host .act:active {
  transform: translateY(1px);
}
:host .share-status {
  max-width: 32rem;
  margin: 0 auto 0.4rem;
  font-size: 0.9rem;
  color: var(--ink-soft);
  word-break: break-word;
}
`,M=(e,t)=>e.querySelector(t),N=60,P=class extends t{static tagName=`home-page`;query={};#e=[];#t=y();#n=S();#r=x();#i=null;#a=null;#o;constructor(){super(A,j)}get#s(){return M(this,`station-picker[data-name="from"]`)}get#c(){return M(this,`station-picker[data-name="home"]`)}async init(){M(this,`[data-swap]`).innerHTML=n.swap,M(this,`[data-share]`).innerHTML=n.share,this.#s.value=this.#t.from,this.#c.value=this.#t.home;let e=D(this.query);e&&(this.#r=e,b(e),history.replaceState(null,``,location.pathname)),this.addEventListener(`change`,e=>{e.target instanceof C&&this.#u()}),this.delegate(`click`,`[data-swap]`,()=>{[this.#s.value,this.#c.value]=[this.#c.value,this.#s.value],this.#u()}),this.delegate(`click`,`[data-depart]`,()=>this.#d()),this.delegate(`click`,`[data-onboard]`,(e,t)=>this.#d(Number(t.dataset.dep))),this.delegate(`click`,`.dep`,(e,t)=>{let n=Number(t.dataset.dep);this.#i=this.#i===n?null:n,this.#g()}),this.delegate(`click`,`[data-clear]`,()=>{this.#n=null,v(null),this.#g()}),this.delegate(`click`,`[data-send]`,()=>this.#f()),this.delegate(`click`,`[data-share]`,()=>this.#f()),this.delegate(`click`,`[data-how-link]`,e=>{e.preventDefault();let t=M(this,`[data-how]`);t.open=!0,t.scrollIntoView({behavior:`smooth`,block:`start`}),t.querySelector(`summary`).focus({preventScroll:!0})}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,b(null),this.#g()});let t=await p();t&&(this.#t=t,this.#s.value=t.from,this.#c.value=t.home),this.#e=await _(),this.#g(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#d());let r=await h();this.#e=r.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#d(),this.#S(r),this.#g(),this.#x()}connected(){this.#o=window.setInterval(()=>this.#g(),2e4),addEventListener(`online`,this.#l),addEventListener(`offline`,this.#l)}disconnectedCallback(){window.clearInterval(this.#o),removeEventListener(`online`,this.#l),removeEventListener(`offline`,this.#l)}#l=()=>{this.#x(),navigator.onLine&&h().then(e=>{this.#e=e.timetables,this.#S(e),this.#g()})};#u(){this.#t={...this.#t,from:this.#s.value.trim(),home:this.#c.value.trim()},this.#i=null,m(this.#t),this.#g()}#d(e){let t=c(new Date);this.#n={from:this.#t.from,home:this.#t.home,date:t.date,boardedAt:t.minutes,...e===void 0?{}:{dep:e,onboard:!0}},this.#i=null,v(this.#n),this.#g(),M(this,`[data-board]`).scrollIntoView({behavior:`smooth`,block:`nearest`})}async#f(){if(!this.#a)return;let{trip:e,est:t}=this.#a,{name:n,includeLink:r}=this.#t,i=r?E(document.baseURI,k(e,t,n)):void 0,a=r?O(e.from,e.home,t,n):d(e.home,t,e.onboard),o=M(this,`[data-share-status]`),s=e=>{o.textContent=e,o.hidden=!1,window.setTimeout(()=>o.hidden=!0,6e3)};try{if(navigator.share){await navigator.share(i?{text:a,url:i}:{text:a});return}await navigator.clipboard.writeText(i?`${a}\n${i}`:a),s(`Copied. Paste it into a message.`)}catch(e){if(e.name===`AbortError`)return;s(i?`${a} ${i}`:a)}}#p(e,t){return e===t.date?{clock:t,now:t.minutes}:e===z(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#m(e,t,n){return r(this.#e,e,t,n)}#h(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=e.onboard?0:Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return s(t,e.boardedAt)}#g(){let e=c(new Date),{from:t,home:n}=this.#t,r=a(this.#e.map(e=>e.entry));this.#s.options=r,this.#c.options=r,this.#b(e);let i=this.#m(t,n,e),o=this.#n,s=o&&this.#p(o.date,e);o&&!s&&(this.#n=null,v(null));let l=this.#n&&s?this.#h(this.#n,this.#m(o.from,o.home,s.clock)):null,d=this.#i===null?void 0:i.find(e=>e.dep===this.#i);this.#i!==null&&!d&&(this.#i=null);let f=u(i,e.minutes,1)[0];this.#a=this.#n&&l?{trip:this.#n,est:l}:null,this.#_(e,s?.now??e.minutes,l,d,f),this.#v(i,e.minutes,l?.journey),this.#y(l,d,f)}#_(e,t,n,r,a){let o=this.#n,s=M(this,`[data-board-title]`),c=M(this,`[data-chip]`),l=M(this,`[data-legs]`),u=M(this,`[data-assumption]`);M(this,`[data-clear]`).hidden=!(o&&n)||!!r,c.hidden=!0,c.className=`chip`;let d=(e,t,n,r)=>{M(this,`[data-eta]`).textContent=t===void 0?`--:--`:i(t),M(this,`[data-eta-place]`).textContent=e?`at ${n}`:``;let a=t===void 0?0:Math.round(t-r);M(this,`[data-countdown]`).textContent=t===void 0?``:a>0?`in ${B(a)}`:a>-30?`due now`:`arrived`,l.innerHTML=e?F(e):``};if(r)s.textContent=r.dep<e.minutes?`If you're on the ${i(r.dep)}`:`If you catch the ${i(r.dep)}`,d(r,r.arr,this.#t.home,e.minutes),u.textContent=`The ${i(r.dep)} ${r.mode.toLowerCase()} from ${this.#t.from} is timetabled to reach ${this.#t.home} at ${i(r.arr)}. This assumes it runs on time.`+I(r)+L(r);else if(o&&n){let e=n.journey;s.textContent=`On the ${i(e.dep)} ${e.mode.toLowerCase()}`,c.hidden=!1,n.delay>0?(c.textContent=`${B(n.delay)} late`,c.classList.add(`chip--late`)):(c.textContent=`On time`,c.classList.add(`chip--ontime`)),d(e,n.eta,o.home,t);let r=`the ${i(e.dep)} ${e.mode.toLowerCase()} from ${o.from}`;u.textContent=(o.onboard?`You said you're on ${r}, so it's taken to be running on time. It's timetabled to reach ${o.home} at ${i(e.arr)}.`:n.delay>0?`You pressed "Departing now" at ${i(n.boardedAt)}. The last service before then was ${r}, so we've assumed that's yours and it's running ${B(n.delay)} late. It's timetabled to reach ${o.home} at ${i(e.arr)}; add the delay and, all things being equal, you arrive at ${i(n.eta)}.`:`You're on ${r}, running on time. It's timetabled to reach ${o.home} at ${i(e.arr)}.`)+I(e,n.delay>0)+L(e)+` On a different service? Tap it in Departures.`}else o&&!n?(s.textContent=`No service found`,d(void 0,void 0,o.home,e.minutes),u.textContent=`No service from ${o.from} to ${o.home} in the last three hours or later today.`,M(this,`[data-clear]`).hidden=!1):a?(s.textContent=`Next ${a.mode.toLowerCase()} ${i(a.dep)}`,d(a,a.arr,this.#t.home,e.minutes),u.textContent=`The next service from ${this.#t.from} leaves at ${i(a.dep)} and is timetabled to reach ${this.#t.home} at ${i(a.arr)}. Press "Departing now" when you leave, or tap the service you're on.`+I(a)+L(a)):(s.textContent=`No more services today`,d(void 0,void 0,this.#t.home,e.minutes),u.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`)}#v(t,n,r){M(this,`[data-dep-title]`).textContent=`Departures to ${this.#t.home}`;let a=M(this,`[data-upcoming]`),s=M(this,`template[data-row]`),c=[...t.filter(e=>e.dep<n&&n-e.dep<=N).slice(-2),...u(t,n,8)];a.replaceChildren(...c.map(t=>{let a=s.content.firstElementChild.cloneNode(!0),c=M(a,`.dep`);c.dataset.dep=String(t.dep);let l=this.#i===t.dep||this.#i===null&&r?.dep===t.dep;c.setAttribute(`aria-pressed`,String(l)),t.dep<n&&c.classList.add(`dep-past`);let u=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t};M(a,`.dep-time`).append(u(`Departs `),i(t.dep)),M(a,`.dep-arr`).append(u(`, arrives `),i(t.arr));let d=M(a,`.dep-mid`),f=t.dep<n?`left ${B(n-t.dep)} ago`:`in ${B(t.dep-n)}`,p=o(t);d.innerHTML=[t.mode,...p.map(e=>e.mode)].map(e).join(``);let m=document.createElement(`span`);m.textContent=`${B(t.arr-t.dep)}, ${p.length?`change at ${p.map(e=>e.station).join(`, `)}`:`direct`}`+(t.temporary?`, changed timetable`:``);let h=document.createElement(`span`);return h.className=`dep-note`,h.textContent=f,d.prepend(u(`, ${t.mode.toLowerCase()}, `)),d.append(m,u(`, `),h),a}));let l=M(this,`[data-empty]`);l.hidden=c.length>0,l.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are loading.`}#y(e,t,r){let a=M(this,`[data-text]`),o=M(this,`[data-send]`),s=M(this,`[data-share]`),c=M(this,`[data-onboard]`),l=M(this,`[data-depart]`);for(let e of[a,o,s,c])e.hidden=!0;l.hidden=!1,l.className=`act act--main`,l.disabled=!this.#e.length;let u=(e,t)=>{e&&(c.hidden=!1,c.dataset.dep=String(e.dep),c.textContent=`I'm on the ${i(e.dep)}`,c.className=t?`act act--main`:`act act--quiet`)};if(t)u(t,!0),l.className=`act act--quiet`;else if(this.#a&&e){l.hidden=!0;let{trip:e,est:t}=this.#a,r=this.#t.contactTel?g(this.#t.contactTel,this.#t.includeLink?`${d(e.home,t,e.onboard)}\n${E(document.baseURI,k(e,t,this.#t.name))}`:d(e.home,t,e.onboard)):null;r?(a.href=r,a.innerHTML=n.message,a.append(`Text ${this.#t.contactName||`them`} ${i(t.eta)}`),a.setAttribute(`aria-label`,`Text ${this.#t.contactName||`them`}: ETA ${i(t.eta)}`),a.hidden=!1,s.hidden=!1):(o.hidden=!1,o.innerHTML=n.share,o.append(`Send my ETA ${i(t.eta)}`))}else u(r,!1)}#b(e){let t=M(this,`[data-shared]`),n=this.#r,r=n&&this.#p(n.date,e);if(!n||!r){n&&(this.#r=null,b(null)),t.hidden=!0;return}let a=this.#m(n.from,n.to,r.clock).find(e=>e.dep===n.dep),o=a?Math.max(0,n.boardedAt-a.dep):Math.max(0,n.boardedAt-n.dep),s=a?a.arr+o:n.eta,c=n.name??`They`;M(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,M(this,`[data-shared-eta]`).textContent=i(s),M(this,`[data-shared-place]`).textContent=`at ${n.to}`;let u=Math.round(s-r.now);M(this,`[data-shared-countdown]`).textContent=u>0?`in ${B(u)}`:u>-30?`should be there by now`:`arrived`,M(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${i(n.boardedAt)} on the ${i(n.dep)} from ${n.from}`+(o>0?`, so it's taken to be running about ${B(o)} late`:`, on time`)+(a&&l(a)?`, ${l(a)}`:``)+`. All things being equal.`+(a?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}async#x(){let e=M(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await f(),n=this.#e.length;e.textContent=n?`Offline. Using the ${n} timetable${n===1?``:`s`} saved on this phone (last checked ${R(t)}).`:`Offline, and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}async#S(e){let t=e.timetables.length,n=await f();M(this,`[data-status]`).textContent=e.offline?`Offline: ${t} timetable${t===1?``:`s`} saved on this phone.`:`${t} timetable${t===1?``:`s`} on this phone`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+`. Checked ${R(n)}.`}};function F(t){let n=o(t),r=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`),a=[`<span>${e(t.mode)}</span>`];for(let t of n)a.push(`<span>change at ${r(t.station)} for the ${i(t.dep)} ${r(t.mode.toLowerCase())}</span>`,`<span>${e(t.mode)}</span>`);return n.length||a.push(`<span>direct</span>`),a.join(``)}function I(e,t=!1){let n=o(e);return n.length?` It's not direct: change `+n.map(e=>`at ${e.station} (due ${i(e.arr)}) to the ${i(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(t?`; we've assumed ${n.length>1?`they wait`:`it waits`} for you.`:`.`):``}function L(e){return e.temporary?` This uses a changed timetable: ${e.source}.`:``}function R(e){return e?new Date(e).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`}function z(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function B(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(P.tagName)||customElements.define(P.tagName,P);export{P as HomeComponent};