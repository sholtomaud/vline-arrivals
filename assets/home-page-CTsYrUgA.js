import{t as e}from"./index-DRt0r4bN.js";var t=`Australia/Melbourne`,n=1440;function r(e){let n=Object.fromEntries(new Intl.DateTimeFormat(`en-AU`,{timeZone:t,year:`numeric`,month:`2-digit`,day:`2-digit`,hour:`2-digit`,minute:`2-digit`,weekday:`short`,hourCycle:`h23`}).formatToParts(e).map(e=>[e.type,e.value]));return{date:`${n.year}-${n.month}-${n.day}`,weekday:[`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`,`Sun`].indexOf(n.weekday),minutes:Number(n.hour)*60+Number(n.minute)}}function i(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}var a=e=>e.toLowerCase().replace(/\s+station$/,``).replace(/[^a-z]/g,``);function o(e){let t=(Math.round(e)%n+n)%n;return`${String(Math.floor(t/60)).padStart(2,`0`)}:${String(t%60).padStart(2,`0`)}`}function s(e,t){return!(e.validFrom&&t<e.validFrom||e.validTo&&t>e.validTo)}function c(e,t,n){return e.dates.length?e.dates.includes(t):e.weekdays.includes(n)}function l(e,t,n){return e.flatMap(e=>e.services.filter(n=>n.cal?e.calendars?.[n.cal]?.includes(t.date)??!1:c(n.days??e.days,t.date,t.weekday)).map(t=>({table:e,service:t,entry:n})))}function u(e){let t=[],n=[],r=new Map;for(let{table:i,service:o,entry:s}of e){let e=n.push({mode:o.mode,note:o.note,entry:s})-1,c=o.stops;for(let n=0;n+1<c.length;n++){let o=c[n],s=c[n+1],l=o[2]??o[1],u=s[1]??s[2];if(l==null||u==null)continue;let d=i.stations[o[0]],f=i.stations[s[0]];r.has(a(d))||r.set(a(d),d),r.has(a(f))||r.set(a(f),f),t.push({from:a(d),to:a(f),dep:l,arr:u,trip:e,board:o[3]!==`d`,alight:s[3]!==`u`})}}return t.sort((e,t)=>e.dep-t.dep||e.arr-t.arr),{connections:t,trips:n,names:r}}function d(e,t,n,r){let i=new Map([[t,r]]),a=new Map,o=new Map;for(let s of e.connections)if(!(s.dep<r)){if((i.get(n)??1/0)<=s.dep)break;if(!o.has(s.trip)){if(!s.board||(i.get(s.from)??1/0)>s.dep)continue;o.set(s.trip,s)}s.alight&&s.arr<(i.get(s.to)??1/0)&&s.to!==t&&(i.set(s.to,s.arr),a.set(s.to,{trip:s.trip,board:o.get(s.trip),alight:s}))}if(!a.has(n))return null;let s=[];for(let e=n,r=0;e!==t&&r<20;r++){let t=a.get(e);if(!t)return null;s.unshift(t),e=t.board.from}return s}function f(e,t,n){let r=u(e),i=a(t),o=a(n);if(i===o)return[];let s=[...new Set(r.connections.filter(e=>e.from===i&&e.board).map(e=>e.dep))],c=[];for(let e of s){let t=d(r,i,o,e);if(!t)continue;let n=r.trips[t[0].trip],a=t.slice(1).map((e,n)=>({station:r.names.get(e.board.from)??e.board.from,arr:t[n].alight.arr,dep:e.board.dep,mode:r.trips[e.trip].mode,source:r.trips[e.trip].entry?.title}));c.push({dep:t[0].board.dep,arr:t[t.length-1].alight.arr,mode:n.mode,note:n.note,source:n.entry?.title??``,temporary:t.some(e=>r.trips[e.trip].entry?.temporary??!1),...a.length?{change:a[0],changes:a}:{}})}let l=new Map;for(let e of c){let t=`${e.dep}-${e.arr}`,n=l.get(t);(!n||(e.changes?.length??0)<(n.changes?.length??0))&&l.set(t,e)}let f=[...l.values()];return f.filter(e=>!f.some(t=>t!==e&&t.dep>=e.dep&&t.arr<=e.arr&&(t.dep>e.dep||t.arr<e.arr))).sort((e,t)=>e.dep-t.dep||e.arr-t.arr)}function p(e,t,n,r){let i=new Set(l(e.tables,r).flatMap(({table:e})=>e.stations.map(a)));return i.has(a(t))&&i.has(a(n))}var m=new WeakMap;function h(e,t,n,r){let i=`${r.date}|${r.weekday}|${a(t)}|${a(n)}`,o=m.get(e)??new Map;m.set(e,o);let c=o.get(i);if(c)return c;let u=e.filter(e=>s(e.entry,r.date)),d=e.some(e=>e.entry.source===`gtfs`)?u.filter(e=>e.entry.source===`gtfs`||e.entry.temporary&&!e.entry.superseded):u,h=e=>e.flatMap(e=>l(e.tables,r,e.entry)),g=d.filter(e=>e.entry.temporary&&p(e,t,n,r)),_=g.length?f(h(g),t,n):[];return _.length||(_=f(h(d.filter(e=>!e.entry.temporary)),t,n)),o.set(i,_),_}function g(e,t,r,a){return[...h(e,t,r,{date:i(a.date,-1),weekday:(a.weekday+6)%7,minutes:a.minutes+n}).filter(e=>e.dep>=1260).map(e=>({...e,dep:e.dep-n,arr:e.arr-n})),...h(e,t,r,a)]}function _(e,t,n=5){return e.filter(e=>e.dep>=t).slice(0,n)}function v(e,t,n=180){let r=e.filter(e=>e.dep<=t&&t-e.dep<=n).at(-1);if(r){let e=t-r.dep;return{journey:r,delay:e,eta:r.arr+e,boardedAt:t}}let i=e.find(e=>e.dep>t);return i?{journey:i,delay:0,eta:i.arr,boardedAt:t}:null}function y(e){return e.changes??(e.change?[e.change]:[])}function b(e){let t=y(e);if(!t.length)return``;if(t.length===1)return`changing at ${t[0].station} to the ${t[0].mode.toLowerCase()}`;let n=t.map(e=>e.station);return`changing at ${n.slice(0,-1).join(`, `)} and ${n.at(-1)}`}function x(e){let t=e.filter(e=>e.source===`gtfs`);t.length&&(e=t);let n=new Map;for(let t of e)for(let e of t.stations??[])n.has(a(e))||n.set(a(e),e);return[...n.values()].sort((e,t)=>e.localeCompare(t))}var S=`vline-arrivals`,C=`vline-arrivals:settings`,w=`vline-arrivals:trip`,T=`vline-arrivals:shared`,E={from:`Southern Cross`,home:`Wendouree`};function D(){return new Promise((e,t)=>{let n=indexedDB.open(S,1);n.onupgradeneeded=()=>{n.result.createObjectStore(`timetables`,{keyPath:`entry.id`}),n.result.createObjectStore(`meta`)},n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error)})}function O(e,t,n){return D().then(r=>new Promise((i,a)=>{let o=r.transaction(e,t),s=n(o.objectStore(e));o.oncomplete=()=>{r.close(),i(s?s.result:void 0)},o.onerror=()=>a(o.error)}))}function k(){try{return{...E,...JSON.parse(localStorage.getItem(C)??`{}`)}}catch{return{...E}}}async function A(e){try{localStorage.setItem(C,JSON.stringify(e))}catch{}await O(`meta`,`readwrite`,t=>t.put(e,`settings`)).catch(()=>{})}async function ee(){if(localStorage.getItem(C))return null;let e=await O(`meta`,`readonly`,e=>e.get(`settings`)).catch(()=>void 0);return e?(localStorage.setItem(C,JSON.stringify(e)),e):null}function j(){try{return JSON.parse(localStorage.getItem(w)??`null`)}catch{return null}}function M(e){e?localStorage.setItem(w,JSON.stringify(e)):localStorage.removeItem(w)}function N(){try{return JSON.parse(localStorage.getItem(T)??`null`)}catch{return null}}function P(e){try{e?localStorage.setItem(T,JSON.stringify(e)):localStorage.removeItem(T)}catch{}}async function F(){return O(`timetables`,`readonly`,e=>e.getAll()).catch(()=>[])}async function I(){return O(`meta`,`readonly`,e=>e.get(`syncedAt`)).catch(()=>void 0)}async function L(e=fetch.bind(globalThis)){let t=await F(),n;try{let t=await e(`data/index.json`,{cache:`no-cache`});if(!t.ok)throw Error(String(t.status));n=await t.json()}catch{return{timetables:t,downloaded:0,removed:0,offline:!0}}let r=await O(`meta`,`readonly`,e=>e.get(`indexHash`)).catch(()=>void 0);if(n.hash&&n.hash===r&&t.length)return await O(`meta`,`readwrite`,e=>e.put(new Date().toISOString(),`syncedAt`)).catch(()=>{}),{timetables:t,downloaded:0,removed:0,offline:!1};let i=n.timetables.some(e=>e.source===`gtfs`);n.timetables=n.timetables.filter(e=>!i||!(e.fallback||e.superseded));let a=new Map(t.map(e=>[e.entry.id,e])),o=new Set(n.timetables.map(e=>e.id)),s=0,c=[];await Promise.all(n.timetables.map(async t=>{let n=a.get(t.id);if(n&&n.entry.sha256===t.sha256)c.push({entry:t,tables:n.tables});else try{let n=await(await e(`data/timetables/${t.id}.json`)).json();c.push({entry:t,tables:n.tables}),s++}catch{n&&c.push(n)}}));let l=t.filter(e=>!o.has(e.entry.id)).length;return await O(`timetables`,`readwrite`,e=>{for(let n of t)o.has(n.entry.id)||e.delete(n.entry.id);for(let t of c)e.put(t)}),await O(`meta`,`readwrite`,e=>e.put(new Date().toISOString(),`syncedAt`)).catch(()=>{}),{timetables:c,downloaded:s,removed:l,offline:!1}}var R=/^-?\d{1,4}$/,z=/^\d{4}-\d{2}-\d{2}$/;function B(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function V(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!z.test(r??``)||![i,a,o].every(e=>R.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function H(e,t,n,r){let i=n.journey,a=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=b(i),l=c?` (${c})`:``;return`🚆 ${a} on the ${o(i.dep)} from ${e}${s}${l}. ETA ${t} ${o(n.eta)}, all things being equal.`}function U(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}function W(e,t){return`Leaving now 🚆 ETA ${e} ${o(t.eta)}`}function G(e){let t=e.trim().startsWith(`+`),n=e.replace(/\D/g,``);return n.length<6||n.length>15?null:(t?`+`:``)+n}function K(e,t){let n=G(e);return n?`sms:${n}?&body=${encodeURIComponent(t)}`:null}function q(e=navigator){let t=e.contacts;return t&&typeof t.select==`function`?t:void 0}async function J(e=navigator){let t=q(e);if(!t)return null;let[n]=await t.select([`name`,`tel`],{multiple:!1}),r=n?.tel?.find(e=>G(e));return r?{name:(n.name?.[0]??``).trim().split(/\s+/)[0]||`them`,tel:r}:null}var Y=`<main class="page">
  <p data-offline class="offline" role="status" hidden></p>

  <section data-shared class="card shared space-y-2" hidden aria-live="polite">
    <p class="eyebrow" data-shared-title>Shared trip</p>
    <p class="eta"><span data-shared-eta>--:--</span> <span class="eta-place" data-shared-place></span></p>
    <p class="countdown" data-shared-countdown></p>
    <p class="detail" data-shared-detail></p>
    <button type="button" data-shared-dismiss class="link">Dismiss</button>
  </section>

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
      <label class="field name">
        <span>Your first name <em>(optional, shown when you share your ETA)</em></span>
        <input name="firstName" autocomplete="given-name" maxlength="30" enterkeyhint="done" />
      </label>
      <fieldset class="contact">
        <legend>Text someone when you leave <em>(optional, kept on this phone only)</em></legend>
        <div class="contact-row">
          <label class="field">
            <span>Name</span>
            <input name="contactName" autocomplete="off" maxlength="30" placeholder="Mum" />
          </label>
          <label class="field">
            <span>Mobile</span>
            <input name="contactTel" type="tel" inputmode="tel" autocomplete="off" maxlength="20" />
          </label>
        </div>
        <button type="button" data-pick-contact class="chip" hidden>📇 Choose contact</button>
      </fieldset>
      <datalist id="stations"></datalist>
    </form>
    <p class="hint" data-saved>Saved on this device as your defaults.</p>
  </section>

  <section class="card space-y-3" aria-labelledby="next-heading">
    <h2 id="next-heading" class="text-lg font-semibold">Next services</h2>
    <ol data-upcoming class="upcoming"></ol>
    <p class="hint" data-empty hidden></p>
  </section>

  <footer class="hint space-y-1">
    <p data-status>Loading timetables…</p>
    <p>
      Timetables come from Victoria's GTFS Schedule data (Department of Transport and Planning,
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>),
      checked weekly, with V/Line's PDF timetables as a fallback. They're kept on this device so the app works
      offline. Estimates assume your train keeps its delay and makes no further time up or loses more. Not
      affiliated with V/Line or the Department; check
      <a href="https://www.vline.com.au/" target="_blank" rel="noopener">vline.com.au</a> for disruptions.
    </p>
  </footer>

  <div class="action-bar">
    <p data-share-status class="share-status" role="status" hidden></p>
    <div class="actions">
      <a data-text class="text" hidden>💬 Text</a>
      <button type="button" data-share class="share" hidden>📤 Share my ETA</button>
      <button type="button" data-depart class="depart">🚆 I'm departing now</button>
    </div>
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
`,X=`:host {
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
:host .actions {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: 0.6rem;
  max-width: 34rem;
  margin: 0 auto;
}
:host .share {
  min-height: 3.5rem;
  padding: 0.9rem 1rem;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--vline);
  background: var(--boba-bg);
  border: 2px solid var(--vline);
  border-radius: 0.8rem;
  cursor: pointer;
  touch-action: manipulation;
}
/* With a trip under way, sharing is the main action. */
:host .actions:has(.share:not([hidden])) .depart {
  font-size: 0.95rem;
  font-weight: 600;
  padding: 0.6rem 0.5rem;
}
:host .share {
  white-space: nowrap;
}
:host .share-status {
  max-width: 34rem;
  margin: 0 auto 0.5rem;
  font-size: 0.85rem;
  text-align: center;
  color: var(--boba-text-muted);
  word-break: break-word;
}
:host .shared {
  border: 2px solid var(--vline);
}
:host .shared .detail {
  font-size: 0.9rem;
}
:host .trip-form .field.name {
  grid-column: 1 / span 2;
}
:host .field em {
  font-style: normal;
  opacity: 0.8;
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

:host .trip-form .contact {
  grid-column: 1 / span 2;
  border: 0;
  padding: 0;
  margin: 0.25rem 0 0;
  min-width: 0;
}
:host .contact legend {
  font-size: 0.8rem;
  color: var(--boba-text-muted);
  margin-bottom: 0.35rem;
}
:host .contact-row {
  display: grid;
  grid-template-columns: 1fr 1.4fr;
  gap: 0.6rem;
  margin-bottom: 0.5rem;
}
/* With someone to text, texting them is the main action, on its own row. */
:host .actions:has(.text:not([hidden])) {
  grid-auto-flow: row;
  grid-template-columns: 1fr 1fr;
}
:host .text {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 3.5rem;
  padding: 0.9rem 1rem;
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
  background: #15803d;
  border-radius: 0.8rem;
  text-decoration: none;
  touch-action: manipulation;
}
:host .text[hidden] {
  display: none;
}
:host .actions:has(.text:not([hidden])) .share {
  min-height: 3rem;
  font-size: 0.95rem;
}
:host .contact-row .field {
  grid-column: auto;
}
/* The bottom bar is taller with the text button: keep the page clear of it. */
:host .page:has(.text:not([hidden])) {
  padding-bottom: calc(10.5rem + env(safe-area-inset-bottom));
}
`,Z=(e,t)=>e.querySelector(t),Q=class extends e{static tagName=`home-page`;query={};#e=[];#t=k();#n=j();#r=N();#i=null;#a;constructor(){super(Y,X)}async init(){let e=Z(this,`[data-trip]`);e.from.value=this.#t.from,e.home.value=this.#t.home,e.firstName.value=this.#t.name??``,e.contactName.value=this.#t.contactName??``,e.contactTel.value=this.#t.contactTel??``,Z(this,`[data-pick-contact]`).hidden=!q();let t=V(this.query);t&&(this.#r=t,P(t),history.replaceState(null,``,location.pathname)),e.addEventListener(`change`,()=>this.#c()),this.delegate(`click`,`[data-swap]`,()=>{[e.from.value,e.home.value]=[e.home.value,e.from.value],this.#c()}),this.delegate(`click`,`[data-depart]`,()=>this.#l()),this.delegate(`click`,`[data-share]`,()=>this.#u()),this.delegate(`click`,`[data-pick-contact]`,async()=>{try{let t=await J();if(!t)return;e.contactName.value=t.name,e.contactTel.value=t.tel,this.#c()}catch{}}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,P(null),this.#h()}),this.delegate(`click`,`[data-clear]`,()=>{this.#n=null,M(null),this.#h()}),this.delegate(`click`,`[data-pick]`,(e,t)=>{this.#n&&(this.#n={...this.#n,dep:Number(t.dataset.pick)},M(this.#n),this.#h())});let n=await ee();n&&(this.#t=n,e.from.value=n.from,e.home.value=n.home,e.firstName.value=n.name??``,e.contactName.value=n.contactName??``,e.contactTel.value=n.contactTel??``),this.#e=await F(),this.#h(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#l());let r=await L();this.#e=r.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#l(),this.#_(r),this.#h(),this.#s()}#o=()=>{this.#s(),navigator.onLine&&L().then(e=>{this.#e=e.timetables,this.#_(e),this.#h()})};async#s(){let e=Z(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await I(),n=t?new Date(t).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`;e.textContent=this.#e.length?`You're offline. Estimates use the ${this.#e.length} timetable${this.#e.length===1?``:`s`} saved on this device (last checked ${n}).`:`You're offline and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}connected(){this.#a=window.setInterval(()=>this.#h(),2e4),addEventListener(`online`,this.#o),addEventListener(`offline`,this.#o)}disconnectedCallback(){window.clearInterval(this.#a),removeEventListener(`online`,this.#o),removeEventListener(`offline`,this.#o)}#c(){let e=Z(this,`[data-trip]`),t=e.firstName.value.trim().slice(0,30),n=e.contactName.value.trim().slice(0,30),r=e.contactTel.value.trim().slice(0,20);this.#t={from:e.from.value.trim(),home:e.home.value.trim(),...t?{name:t}:{},...n?{contactName:n}:{},...r?{contactTel:r}:{}},A(this.#t);let i=Z(this,`[data-saved]`);i.textContent=`Saved: ${this.#t.from} → ${this.#t.home} is your default.`,this.#h()}#l(){let e=r(new Date);this.#n={...this.#t,date:e.date,boardedAt:e.minutes},M(this.#n),this.#h()}async#u(){if(!this.#i)return;let{trip:e,est:t}=this.#i,n=this.#t.name,r=B(document.baseURI,U(e,t,n)),i=H(e.from,e.home,t,n),a=Z(this,`[data-share-status]`),o=e=>{a.textContent=e,a.hidden=!1,window.setTimeout(()=>a.hidden=!0,6e3)};try{if(navigator.share){await navigator.share({title:`My ETA`,text:i,url:r});return}await navigator.clipboard.writeText(`${i}\n${r}`),o(`Copied. Paste it into a message to whoever is waiting for you.`)}catch(e){if(e.name===`AbortError`)return;o(`${i} ${r}`)}}#d(e,t){return e===t.date?{clock:t,now:t.minutes}:e===te(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#f(e){let t=Z(this,`[data-shared]`),n=this.#r,r=n&&this.#d(n.date,e);if(!n||!r){n&&(this.#r=null,P(null)),t.hidden=!0;return}let i=this.#p(n.from,n.to,r.clock).find(e=>e.dep===n.dep),a=i?Math.max(0,n.boardedAt-i.dep):Math.max(0,n.boardedAt-n.dep),s=i?i.arr+a:n.eta,c=n.name??`They`;Z(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,Z(this,`[data-shared-eta]`).textContent=o(s),Z(this,`[data-shared-place]`).textContent=`at ${n.to}`;let l=Math.round(s-r.now);Z(this,`[data-shared-countdown]`).textContent=l>0?`About ${$(l)} from now.`:l>-30?`Should be there by now.`:`Arrived.`,Z(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${o(n.boardedAt)} on the ${o(n.dep)} from ${n.from}`+(a>0?`, so it's taken to be running about ${$(a)} late`:`, on time`)+(i&&b(i)?`, ${b(i)}`:``)+`. All things being equal.`+(i?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}#p(e,t,n){return g(this.#e,e,t,n)}#m(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return v(t,e.boardedAt)}#h(){let e=r(new Date),{from:t,home:n}=this.#t,i=Z(this,`#stations`),a=x(this.#e.map(e=>e.entry));i.options.length!==a.length&&i.replaceChildren(...a.map(e=>Object.assign(document.createElement(`option`),{value:e})));let s=this.#p(t,n,e);this.#g(s,e.minutes),Z(this,`[data-depart]`).disabled=!s.length,this.#f(e);let c=Z(this,`[data-result]`),l=Z(this,`[data-share]`);this.#i=null,l.hidden=!0;let u=Z(this,`[data-text]`);u.hidden=!0;let d=this.#n,f=d&&this.#d(d.date,e);if(d&&!f&&(this.#n=null,M(null)),!d||!f){c.hidden=!0;return}let p=f.clock,m=f.now,h=this.#p(d.from,d.home,p),g=this.#m(d,h);if(c.hidden=!1,!g){Z(this,`[data-eta]`).textContent=`--:--`,Z(this,`[data-eta-place]`).textContent=``,Z(this,`[data-countdown]`).textContent=``,Z(this,`[data-assumption]`).textContent=`No service from ${d.from} to ${d.home} found in the last three hours or later today.`,Z(this,`[data-alternatives]`).replaceChildren();return}this.#i={trip:d,est:g},l.hidden=!1;let _=this.#t.contactTel?K(this.#t.contactTel,W(d.home,g)):null;_&&(u.href=_,u.textContent=`💬 Text ${this.#t.contactName||`them`}: ETA ${o(g.eta)}`,u.hidden=!1);let v=g.journey;Z(this,`[data-eta]`).textContent=o(g.eta),Z(this,`[data-eta-place]`).textContent=`at ${d.home}`;let b=Math.round(g.eta-m);Z(this,`[data-countdown]`).textContent=b>0?`About ${$(b)} from now.`:b>-30?`You should be there by now.`:`Arrived.`;let S=o(g.boardedAt),C=`the ${o(v.dep)} ${v.mode.toLowerCase()} from ${d.from}`,w=y(v),T=w.length?` It's not direct: change `+w.map(e=>`at ${e.station} (due ${o(e.arr)}) to the ${o(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(g.delay>0?`; we've assumed ${w.length>1?`they wait`:`it waits`} for you.`:`.`):``,E=v.temporary?` Using the temporary timetable: ${v.source}.`:``;Z(this,`[data-assumption]`).textContent=(g.delay>0?`You pressed "departing now" at ${S}. The last scheduled service before then was ${C}, so we've assumed that's your ${v.mode.toLowerCase()} and it's running ${$(g.delay)} late. It's timetabled to reach ${d.home} at ${o(v.arr)}; add the ${$(g.delay)} delay and, all things being equal, you arrive at ${o(g.eta)}.`:`You're on ${C}, running on time. It's timetabled to reach ${d.home} at ${o(v.arr)}.`)+T+E;let D=h.indexOf(v),O=[h[D-1],h[D+1]].filter(e=>!!e&&d.boardedAt-e.dep<=180&&e.dep-d.boardedAt<=30);Z(this,`[data-alternatives]`).replaceChildren(...O.map(e=>{let t=document.createElement(`button`);return t.type=`button`,t.className=`chip`,t.dataset.pick=String(e.dep),t.textContent=`Actually on the ${o(e.dep)}`,t}))}#g(e,t){let n=Z(this,`[data-upcoming]`),r=Z(this,`template[data-row]`),i=_(e,t,6);n.replaceChildren(...i.map(e=>{let n=r.content.firstElementChild.cloneNode(!0);return Z(n,`.dep`).textContent=o(e.dep),Z(n,`.arr`).textContent=o(e.arr),Z(n,`.meta`).textContent=`${$(e.arr-e.dep)} · in ${$(e.dep-t)}`+(y(e).length===1?` · change at ${e.change.station} (${e.change.mode.toLowerCase()})`:y(e).length>1?` · ${y(e).length} changes: ${y(e).map(e=>e.station).join(`, `)}`:``)+(e.temporary?` · temporary timetable`:``),n}));let a=Z(this,`[data-empty]`);a.hidden=i.length>0,a.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`}#_(e){let t=e.timetables.filter(e=>e.entry.temporary).length;Z(this,`[data-status]`).textContent=e.offline?`Offline: using ${e.timetables.length} saved timetables.`:`${e.timetables.length} timetable${e.timetables.length===1?``:`s`} on this device`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+(t?` (${t} temporary).`:`.`)}};function te(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function $(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(Q.tagName)||customElements.define(Q.tagName,Q);export{Q as HomeComponent};