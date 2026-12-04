import{t as e}from"./index-dkKGSwW4.js";var t=`Australia/Melbourne`,n=1440;function r(e){let n=Object.fromEntries(new Intl.DateTimeFormat(`en-AU`,{timeZone:t,year:`numeric`,month:`2-digit`,day:`2-digit`,hour:`2-digit`,minute:`2-digit`,weekday:`short`,hourCycle:`h23`}).formatToParts(e).map(e=>[e.type,e.value]));return{date:`${n.year}-${n.month}-${n.day}`,weekday:[`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`,`Sun`].indexOf(n.weekday),minutes:Number(n.hour)*60+Number(n.minute)}}function i(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}var a=e=>e.toLowerCase().replace(/\s+station$/,``).replace(/[^a-z]/g,``);function o(e){let t=(Math.round(e)%n+n)%n;return`${String(Math.floor(t/60)).padStart(2,`0`)}:${String(t%60).padStart(2,`0`)}`}function s(e,t){return!(e.validFrom&&t<e.validFrom||e.validTo&&t>e.validTo)}function c(e,t,n){return e.days.dates.length?e.days.dates.includes(t):e.days.weekdays.includes(n)}function l(e,t,n){let r=e.stations.findIndex(e=>a(e)===a(t)),i=e.stations.findIndex(e=>a(e)===a(n));if(r<0||i<0)return[];let o=[];for(let t of e.services){let e=t.stops.findIndex(e=>e[0]===r),n=t.stops.findIndex(e=>e[0]===i);if(e<0||n<0||e>=n)continue;let a=t.stops[e][2]??t.stops[e][1],s=t.stops[n][1]??t.stops[n][2];a!=null&&s!=null&&t.stops[e][3]!==`d`&&t.stops[n][3]!==`u`&&o.push({dep:a,arr:s,mode:t.mode,note:t.note})}return o}function u(e,t,n,r){let i=i=>{let a=[];for(let{entry:o,tables:u}of e)if(o.temporary===i&&s(o,r.date)){for(let e of u)if(c(e,r.date,r.weekday))for(let r of l(e,t,n))a.push({...r,source:o.title,temporary:i})}return a},a=i(!0),o=a.length?a:i(!1),u=new Set;return o.filter(e=>{let t=`${e.dep}-${e.arr}`;return!u.has(t)&&(u.add(t),!0)}).sort((e,t)=>e.dep-t.dep||e.arr-t.arr)}function d(e,t,r,a){return[...u(e,t,r,{date:i(a.date,-1),weekday:(a.weekday+6)%7,minutes:a.minutes+n}).filter(e=>e.dep>=1260).map(e=>({...e,dep:e.dep-n,arr:e.arr-n})),...u(e,t,r,a)]}function f(e,t,n=5){return e.filter(e=>e.dep>=t).slice(0,n)}function p(e,t,n=180){let r=e.filter(e=>e.dep<=t&&t-e.dep<=n).at(-1);if(r){let e=t-r.dep;return{journey:r,delay:e,eta:r.arr+e,boardedAt:t}}let i=e.find(e=>e.dep>t);return i?{journey:i,delay:0,eta:i.arr,boardedAt:t}:null}function m(e){let t=new Map;for(let n of e)for(let e of n.stations??[])t.has(a(e))||t.set(a(e),e);return[...t.values()].sort((e,t)=>e.localeCompare(t))}var h=`vline-arrivals`,g=`vline-arrivals:settings`,_=`vline-arrivals:trip`,v={from:`Southern Cross`,home:`Wendouree`};function y(){return new Promise((e,t)=>{let n=indexedDB.open(h,1);n.onupgradeneeded=()=>{n.result.createObjectStore(`timetables`,{keyPath:`entry.id`}),n.result.createObjectStore(`meta`)},n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error)})}function b(e,t,n){return y().then(r=>new Promise((i,a)=>{let o=r.transaction(e,t),s=n(o.objectStore(e));o.oncomplete=()=>{r.close(),i(s?s.result:void 0)},o.onerror=()=>a(o.error)}))}function x(){try{return{...v,...JSON.parse(localStorage.getItem(g)??`{}`)}}catch{return{...v}}}async function S(e){try{localStorage.setItem(g,JSON.stringify(e))}catch{}await b(`meta`,`readwrite`,t=>t.put(e,`settings`)).catch(()=>{})}async function C(){if(localStorage.getItem(g))return null;let e=await b(`meta`,`readonly`,e=>e.get(`settings`)).catch(()=>void 0);return e?(localStorage.setItem(g,JSON.stringify(e)),e):null}function w(){try{return JSON.parse(localStorage.getItem(_)??`null`)}catch{return null}}function T(e){e?localStorage.setItem(_,JSON.stringify(e)):localStorage.removeItem(_)}async function E(){return b(`timetables`,`readonly`,e=>e.getAll()).catch(()=>[])}async function D(){return b(`meta`,`readonly`,e=>e.get(`syncedAt`)).catch(()=>void 0)}async function O(e=fetch.bind(globalThis)){let t=await E(),n;try{let t=await e(`data/index.json`,{cache:`no-cache`});if(!t.ok)throw Error(String(t.status));n=await t.json()}catch{return{timetables:t,downloaded:0,removed:0,offline:!0}}let r=await b(`meta`,`readonly`,e=>e.get(`indexHash`)).catch(()=>void 0);if(n.hash&&n.hash===r&&t.length)return await b(`meta`,`readwrite`,e=>e.put(new Date().toISOString(),`syncedAt`)).catch(()=>{}),{timetables:t,downloaded:0,removed:0,offline:!1};let i=new Map(t.map(e=>[e.entry.id,e])),a=new Set(n.timetables.map(e=>e.id)),o=0,s=[];await Promise.all(n.timetables.map(async t=>{let n=i.get(t.id);if(n&&n.entry.sha256===t.sha256)s.push({entry:t,tables:n.tables});else try{let n=await(await e(`data/timetables/${t.id}.json`)).json();s.push({entry:t,tables:n.tables}),o++}catch{n&&s.push(n)}}));let c=t.filter(e=>!a.has(e.entry.id)).length;return await b(`timetables`,`readwrite`,e=>{for(let n of t)a.has(n.entry.id)||e.delete(n.entry.id);for(let t of s)e.put(t)}),await b(`meta`,`readwrite`,e=>e.put(new Date().toISOString(),`syncedAt`)).catch(()=>{}),{timetables:s,downloaded:o,removed:c,offline:!1}}var k=`<main class="page">
  <p data-offline class="offline" role="status" hidden></p>

  <section data-result class="card result space-y-3" hidden aria-live="polite">
    <p class="eyebrow" data-result-label>Estimated arrival</p>
    <p class="eta"><span data-eta>--:--</span> <span class="eta-place" data-eta-place></span></p>
    <p class="countdown" data-countdown></p>
    <div class="assumption" role="note">
      <strong>Assumption</strong>
      <p data-assumption></p>
    </div>
    <div class="flex flex-wrap gap-2" data-alternatives></div>
    <button type="button" data-clear class="link">Clear this trip</button>
  </section>

  <section class="card space-y-4" aria-labelledby="trip-heading">
    <h1 id="trip-heading" class="text-xl font-bold">Your trip</h1>
    <form data-trip class="trip-form">
      <label class="field">
        <span>From</span>
        <input name="from" list="stations" autocomplete="off" enterkeyhint="next" required />
      </label>
      <label class="field">
        <span>Home</span>
        <input name="home" list="stations" autocomplete="off" enterkeyhint="done" required />
      </label>
      <button type="button" data-swap class="swap" aria-label="Swap stations" title="Swap">⇅</button>
      <datalist id="stations"></datalist>
    </form>
    <p class="hint" data-saved>Saved on this device as your defaults.</p>
  </section>

  <section class="card space-y-3" aria-labelledby="next-heading">
    <h2 id="next-heading" class="text-lg font-semibold">Next direct services</h2>
    <ol data-upcoming class="upcoming"></ol>
    <p class="hint" data-empty hidden></p>
  </section>

  <footer class="hint space-y-1">
    <p data-status>Loading timetables…</p>
    <p>
      Times come from V/Line's published PDF timetables, checked weekly, and are kept on this device so the app works offline. Estimates assume your train keeps
      its delay and makes no further time up or loses more. Not affiliated with V/Line; check
      <a href="https://www.vline.com.au/" target="_blank" rel="noopener">vline.com.au</a> for disruptions.
    </p>
  </footer>

  <div class="action-bar">
    <button type="button" data-depart class="depart">🚆 I'm departing now</button>
  </div>
</main>

<template data-row>
  <li>
    <span class="dep"></span>
    <span class="arrow">→</span>
    <span class="arr"></span>
    <span class="meta"></span>
  </li>
</template>
`,A=`:host {
  display: block;
  --vline: #7b2c83;
  --vline-dark: #5c1f63;
}
:host .page {
  max-width: 36rem;
  margin: 0 auto;
  padding: 1rem max(1rem, env(safe-area-inset-right)) 0 max(1rem, env(safe-area-inset-left));
  /* Room for the fixed action bar. */
  padding-bottom: calc(6.5rem + env(safe-area-inset-bottom));
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
:host .action-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 40;
  padding: 0.75rem max(1rem, env(safe-area-inset-right)) calc(0.75rem + env(safe-area-inset-bottom))
    max(1rem, env(safe-area-inset-left));
  background: var(--boba-nav-bg);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-top: 1px solid var(--boba-border);
}
:host .action-bar .depart {
  display: block;
  max-width: 34rem;
  margin: 0 auto;
}
:host .offline {
  font-size: 0.85rem;
  padding: 0.6rem 0.8rem;
  border-radius: 0.6rem;
  background: rgba(100, 116, 139, 0.15);
  border: 1px solid var(--boba-border);
}
:host .card {
  background: var(--boba-surface);
  border: 1px solid var(--boba-border);
  border-radius: 1rem;
  padding: 1.25rem;
}
:host .trip-form {
  display: grid;
  grid-template-columns: 1fr auto;
  column-gap: 0.6rem;
  row-gap: 0.6rem;
  align-items: end;
}
:host .trip-form .field {
  grid-column: 1;
}
:host .trip-form .swap {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: center;
  margin-top: 1.2rem;
}
:host .field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.8rem;
  color: var(--boba-text-muted);
  min-width: 0;
}
:host .field input {
  /* 16px or more stops iOS zooming into the field. */
  font-size: max(1rem, 16px);
  color: var(--boba-text);
  background: var(--boba-bg);
  border: 1px solid var(--boba-border);
  border-radius: 0.6rem;
  padding: 0.6rem 0.7rem;
  width: 100%;
}
:host .field input:focus {
  outline: 2px solid var(--vline);
  outline-offset: 1px;
}
:host .swap {
  height: 2.75rem;
  width: 2.75rem;
  border-radius: 999px;
  border: 1px solid var(--boba-border);
  background: var(--boba-bg);
  font-size: 1.1rem;
  cursor: pointer;
}
:host .depart {
  width: 100%;
  min-height: 3.5rem;
  padding: 0.9rem 1rem;
  font-size: 1.15rem;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  font-weight: 700;
  color: #fff;
  background: var(--vline);
  border: 0;
  border-radius: 0.8rem;
  cursor: pointer;
}
:host .depart:active {
  transform: scale(0.99);
}
:host .depart:hover {
  background: var(--vline-dark);
}
:host .depart:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
:host .hint {
  font-size: 0.8rem;
  color: var(--boba-text-muted);
}
:host .hint a {
  text-decoration: underline;
}
:host .eyebrow {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--boba-text-muted);
}
:host .eta {
  font-size: 3rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
:host .eta-place {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--boba-text-muted);
}
:host .countdown {
  font-weight: 600;
}
:host .assumption {
  border-left: 4px solid #d97706;
  background: rgba(217, 119, 6, 0.1);
  border-radius: 0.5rem;
  padding: 0.7rem 0.9rem;
  font-size: 0.9rem;
}
:host .assumption strong {
  color: #b45309;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
:host .chip {
  font-size: 0.85rem;
  min-height: 2.5rem;
  padding: 0.4rem 0.9rem;
  border-radius: 999px;
  border: 1px solid var(--boba-border);
  background: var(--boba-bg);
  cursor: pointer;
}
:host .chip:hover {
  border-color: var(--vline);
}
:host .link {
  font-size: 0.8rem;
  color: var(--boba-text-muted);
  text-decoration: underline;
  background: none;
  border: 0;
  cursor: pointer;
  padding: 0;
}
:host .upcoming {
  list-style: none;
  padding: 0;
  margin: 0;
}
:host .upcoming li {
  display: grid;
  grid-template-columns: 3.5rem 1rem 3.5rem 1fr;
  gap: 0.4rem;
  align-items: baseline;
  padding: 0.5rem 0;
  border-top: 1px solid var(--boba-border);
  font-variant-numeric: tabular-nums;
}
:host .upcoming li:first-child {
  border-top: 0;
}
:host .upcoming .dep,
:host .upcoming .arr {
  font-weight: 700;
}
:host .upcoming .arrow {
  color: var(--boba-text-muted);
}
:host .upcoming .meta {
  font-size: 0.75rem;
  color: var(--boba-text-muted);
  text-align: right;
}
`,j=(e,t)=>e.querySelector(t),M=class extends e{static tagName=`home-page`;query={};#e=[];#t=x();#n=w();#r;constructor(){super(k,A)}async init(){let e=j(this,`[data-trip]`);e.from.value=this.#t.from,e.home.value=this.#t.home,e.addEventListener(`change`,()=>this.#o()),this.delegate(`click`,`[data-swap]`,()=>{[e.from.value,e.home.value]=[e.home.value,e.from.value],this.#o()}),this.delegate(`click`,`[data-depart]`,()=>this.#s()),this.delegate(`click`,`[data-clear]`,()=>{this.#n=null,T(null),this.#u()}),this.delegate(`click`,`[data-pick]`,(e,t)=>{this.#n&&(this.#n={...this.#n,dep:Number(t.dataset.pick)},T(this.#n),this.#u())});let t=await C();t&&(this.#t=t,e.from.value=t.from,e.home.value=t.home),this.#e=await E(),this.#u(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#s());let n=await O();this.#e=n.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#s(),this.#f(n),this.#u(),this.#a()}#i=()=>{this.#a(),navigator.onLine&&O().then(e=>{this.#e=e.timetables,this.#f(e),this.#u()})};async#a(){let e=j(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await D(),n=t?new Date(t).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`;e.textContent=this.#e.length?`You're offline. Estimates use the ${this.#e.length} timetable${this.#e.length===1?``:`s`} saved on this device (last checked ${n}).`:`You're offline and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}connected(){this.#r=window.setInterval(()=>this.#u(),2e4),addEventListener(`online`,this.#i),addEventListener(`offline`,this.#i)}disconnectedCallback(){window.clearInterval(this.#r),removeEventListener(`online`,this.#i),removeEventListener(`offline`,this.#i)}#o(){let e=j(this,`[data-trip]`);this.#t={from:e.from.value.trim(),home:e.home.value.trim()},S(this.#t);let t=j(this,`[data-saved]`);t.textContent=`Saved: ${this.#t.from} → ${this.#t.home} is your default.`,this.#u()}#s(){let e=r(new Date);this.#n={...this.#t,date:e.date,boardedAt:e.minutes},T(this.#n),this.#u()}#c(e,t,n){return d(this.#e,e,t,n)}#l(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return p(t,e.boardedAt)}#u(){let e=r(new Date),{from:t,home:n}=this.#t,i=j(this,`#stations`),a=m(this.#e.map(e=>e.entry));i.options.length!==a.length&&i.replaceChildren(...a.map(e=>Object.assign(document.createElement(`option`),{value:e})));let s=this.#c(t,n,e);this.#d(s,e.minutes),j(this,`[data-depart]`).disabled=!s.length;let c=j(this,`[data-result]`),l=this.#n,u=l&&l.date!==e.date;if(l&&u&&(e.minutes>360||l.date<N(e.date,-1))&&(this.#n=null,T(null)),!this.#n||!l){c.hidden=!0;return}let d=u?{date:l.date,weekday:(e.weekday+6)%7,minutes:l.boardedAt}:e,f=e.minutes+(u?1440:0),p=this.#c(l.from,l.home,d),h=this.#l(l,p);if(c.hidden=!1,!h){j(this,`[data-eta]`).textContent=`--:--`,j(this,`[data-eta-place]`).textContent=``,j(this,`[data-countdown]`).textContent=``,j(this,`[data-assumption]`).textContent=`No direct service from ${l.from} to ${l.home} found in the last three hours or later today.`,j(this,`[data-alternatives]`).replaceChildren();return}let g=h.journey;j(this,`[data-eta]`).textContent=o(h.eta),j(this,`[data-eta-place]`).textContent=`at ${l.home}`;let _=Math.round(h.eta-f);j(this,`[data-countdown]`).textContent=_>0?`About ${P(_)} from now.`:_>-30?`You should be there by now.`:`Arrived.`;let v=o(h.boardedAt),y=`the ${o(g.dep)} ${g.mode.toLowerCase()} from ${l.from}`;j(this,`[data-assumption]`).textContent=h.delay>0?`You pressed "departing now" at ${v}. The last scheduled direct service before then was ${y}, so we've assumed that's your ${g.mode.toLowerCase()} and it's running ${P(h.delay)} late. It's timetabled to reach ${l.home} at ${o(g.arr)}; add the ${P(h.delay)} delay and, all things being equal, you arrive at ${o(h.eta)}.`+(g.temporary?` (Using the temporary timetable: ${g.source}.)`:``):`You're on ${y}, running on time. It's timetabled to reach ${l.home} at ${o(g.arr)}.`+(g.temporary?` (Temporary timetable: ${g.source}.)`:``);let b=p.indexOf(g),x=[p[b-1],p[b+1]].filter(e=>!!e&&l.boardedAt-e.dep<=180&&e.dep-l.boardedAt<=30);j(this,`[data-alternatives]`).replaceChildren(...x.map(e=>{let t=document.createElement(`button`);return t.type=`button`,t.className=`chip`,t.dataset.pick=String(e.dep),t.textContent=`Actually on the ${o(e.dep)}`,t}))}#d(e,t){let n=j(this,`[data-upcoming]`),r=j(this,`template[data-row]`),i=f(e,t,6);n.replaceChildren(...i.map(e=>{let n=r.content.firstElementChild.cloneNode(!0);return j(n,`.dep`).textContent=o(e.dep),j(n,`.arr`).textContent=o(e.arr),j(n,`.meta`).textContent=`${P(e.arr-e.dep)} · in ${P(e.dep-t)}`+(e.temporary?` · temporary timetable`:``),n}));let a=j(this,`[data-empty]`);a.hidden=i.length>0,a.textContent=this.#e.length?`No more direct services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`}#f(e){let t=e.timetables.filter(e=>e.entry.temporary).length;j(this,`[data-status]`).textContent=e.offline?`Offline: using ${e.timetables.length} saved timetables.`:`${e.timetables.length} timetable${e.timetables.length===1?``:`s`} on this device`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+(t?` (${t} temporary).`:`.`)}};function N(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function P(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(M.tagName)||customElements.define(M.tagName,M);export{M as HomeComponent};