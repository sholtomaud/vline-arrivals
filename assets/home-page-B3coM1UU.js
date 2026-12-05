import{n as e,r as t,t as n}from"./index-D5bPUV8n.js";import{a as r,c as i,d as a,i as o,l as s,n as c,o as l,r as u,t as d,u as f}from"./eta-service-ayBavKLA.js";import{_ as p,a as m,c as h,d as g,f as _,g as v,h as y,i as b,l as x,m as S,o as C,p as w,s as ee,u as te}from"./text-message-xMA2PRM3.js";import{StationPicker as ne}from"./station-picker-B2sfKYpg.js";var T=/^-?\d{1,4}$/,E=/^\d{4}-\d{2}-\d{2}$/;function D(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function O(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!E.test(r??``)||![i,a,o].every(e=>T.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function k(e,t,n,r){let i=n.journey,a=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=d(i),l=c?` (${c})`:``;return`🚆 ${a} on the ${o(i.dep)} from ${e}${s}${l}. ETA ${t} ${o(n.eta)}, all things being equal.`}function A(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}var j=2.5;function M(e,t){let n=Math.PI/180,r=(t.lat-e.lat)*n,i=(t.lon-e.lon)*n,a=Math.sin(r/2)**2+Math.cos(e.lat*n)*Math.cos(t.lat*n)*Math.sin(i/2)**2;return 12742*Math.asin(Math.sqrt(a))}var N=e=>e.lat!==void 0&&e.lon!==void 0;function re(e,t,n){let r=111.32*Math.cos((t.lat+n.lat)/2*(Math.PI/180)),i=110.57,[a,o,s,c,l,u]=[t.lon*r,t.lat*i,n.lon*r,n.lat*i,e.lon*r,e.lat*i],d=s-a,f=c-o,p=d*d+f*f,m=p?Math.max(0,Math.min(1,((l-a)*d+(u-o)*f)/p)):0;return{f:m,km:Math.hypot(l-(a+m*d),u-(o+m*f))}}function ie(e,t){let n=null;for(let r of e.path??[]){if(!N(r))continue;let e=M(t,r);(!n||e<n.km)&&(n={name:r.name,km:e})}return n}function P(e,t,n){let r=e.path??[],i=null;for(let e=0;e+1<r.length;e++){let n=r[e],a=r[e+1];if(!N(n)||!N(a))continue;let{f:o,km:s}=re(t,n,a);(!i||s<i.km-1e-9)&&(i={km:s,t:n.t+o*(a.t-n.t)})}if(!i||i.km>j)return null;let a=Math.round(n-i.t),o=Math.max(0,a),s=e.arr+o,c=[...r].reverse().find(N);return{delay:o,early:Math.max(0,-a),eta:s,minutesLeft:Math.round(s-n),near:ie(e,t)?.name??``,kmToGo:c?M(t,c):NaN}}function ae(e,t){return[...e,t].slice(-200)}var F=e=>e<720?`morning`:`later`,I=e=>e<5?`weekday`:`weekend`;function L(e,t){let n=new Map;for(let r of e){if(F(r.minutes)!==F(t.minutes))continue;let e=`${s(r.from)}>${s(r.to)}`,i=n.get(e)??{from:r.from,to:r.to,n:0};i.n++,n.set(e,i)}let r=[...n.values()].sort((e,t)=>t.n-e.n);return!r.length||r[0].n<2||r[0].n===r[1]?.n?null:{from:r[0].from,to:r[0].to}}function R(e,t,n,r){let i=new Map;for(let a of e)a.dep!==void 0&&s(a.from)===s(t)&&s(a.to)===s(n)&&I(a.weekday)===I(r.weekday)&&i.set(a.dep,(i.get(a.dep)??0)+1);let a=[...i.entries()].sort((e,t)=>t[1]-e[1]);return!a.length||a[0][1]<2||a[0][1]===a[1]?.[1]?null:a[0][0]}var z=e=>{let t=[...e].sort((e,t)=>e-t);return t.length?t[Math.floor((t.length-1)/2)]:NaN},B=e=>[e.mode,...c(e).map(e=>e.mode)].some(e=>e.toUpperCase()!==`TRAIN`);function V(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),{date:n.toISOString().slice(0,10),weekday:(n.getUTCDay()+6)%7}}function H(e){return new Date(`${e}T12:00:00Z`).toLocaleDateString(`en-AU`,{weekday:`short`,day:`numeric`,month:`short`,timeZone:`UTC`}).replace(/,/g,``)}function U(e,t,n,r,i=14){let a=Array.from({length:i},(i,a)=>{let o=V(r.date,a),s=l(e,t,n,{...o,minutes:0}),c=s.length?s.filter(B).length/s.length:0;return{...o,list:s,coachShare:c,typical:z(s.map(e=>e.arr-e.dep))}}),o=e=>{let t=a.filter(t=>I(t.weekday)===I(e)&&t.list.length),n=t.filter(e=>e.coachShare===0);return{typical:z((n.length?n:t).map(e=>e.typical)),byTrain:n.length>0,normallyRuns:t.length>0}},s=[];for(let e of a){let n=o(e.weekday),r=Number.isFinite(e.typical-n.typical)?Math.max(0,Math.round(e.typical-n.typical)):0,i=H(e.date);if(!e.list.length)n.normallyRuns&&s.push(W(e.date,i,`none`,0,`no services`));else if(n.byTrain&&e.coachShare>.5){let n=e.list.filter(B).sort((e,t)=>e.arr-e.dep-(t.arr-t.dep))[0],a=c(n).find(e=>e.mode.toUpperCase()!==`TRAIN`),o=n.mode.toUpperCase()===`TRAIN`?a?.station??t:t,l=r>=5?`, about ${r} min longer`:``;s.push(W(e.date,i,`coach`,r,`coach from ${o}${l}`))}else r>=15&&s.push(W(e.date,i,`longer`,r,`about ${r} min longer than usual`))}return s}function W(e,t,n,r,i){return{date:e,label:t,kind:n,extra:r,what:i,text:`${t}: ${i}`}}function G(e){let t=[];for(let n of e){let e=t.at(-1);e&&e.what===n.what&&V(e.last,1).date===n.date?(e.last=n.date,e.lastLabel=n.label):t.push({...n,last:n.date,lastLabel:n.label})}return t.map(({last:e,lastLabel:t,...n})=>e===n.date?n:{...n,text:`${n.label} to ${t}: ${n.what}`})}var K=`<main class="home" id="main">
  <h1 class="sr-only">When you'll get home</h1>

  <p data-offline class="notice" role="status" hidden></p>

  <div class="alarm" data-alarm role="alert" hidden>
    <p class="alarm-text" data-alarm-text></p>
    <button type="button" class="alarm-ok" data-alarm-ok>OK, I'm awake</button>
  </div>

  <section class="arrived" data-arrived hidden aria-labelledby="arrived-title">
    <h2 class="arrived-title" id="arrived-title" data-arrived-title>Arrived</h2>
    <div class="arrived-actions">
      <a class="act act--go" data-arrived-text href="sms:" hidden></a>
      <button type="button" class="act act--go" data-arrived-send hidden>Send "Arrived"</button>
      <button type="button" class="act act--quiet" data-arrived-end>End trip</button>
    </div>
  </section>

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

  <p class="commute-note" data-commute-note role="status" hidden></p>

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
    <p class="board-live" data-live hidden></p>
    <div class="board-foot">
      <a href="#how" class="board-link" data-how-link>How we worked this out</a>
      <button type="button" class="board-link" data-track hidden>Follow by GPS</button>
      <button type="button" class="board-link" data-clear hidden>End trip</button>
    </div>
  </section>

  <section class="works" data-works hidden aria-labelledby="works-title">
    <h2 class="section-title" id="works-title">Changes to your trip</h2>
    <ul class="works-list" data-works-list></ul>
  </section>

  <section class="departures" aria-labelledby="dep-title">
    <div class="dep-head">
      <h2 class="section-title" id="dep-title" data-dep-title>Departures</h2>
      <button type="button" class="now-button" data-now hidden>Back to now</button>
    </div>
    <p class="hint" id="dep-hint">Today's services. Scroll for earlier and later; tap one to see when it gets you there.</p>
    <div class="dep-scroll" data-dep-scroll tabindex="0" role="region" aria-label="Today's departures">
      <ol data-upcoming class="dep-list" aria-describedby="dep-hint"></ol>
    </div>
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
`,q=`:host {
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
  grid-template-columns: 1fr 2.6rem 1fr;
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

/* Following by GPS. */
:host .board-live {
  margin: 0.45rem 0 0;
  font-size: 0.95rem;
  color: var(--on-line);
}
:host .board-live::before {
  content: '';
  display: inline-block;
  width: 0.6rem;
  height: 0.6rem;
  margin-right: 0.45rem;
  border-radius: 50%;
  background: #7cf0a8;
  vertical-align: 0.05rem;
}
:host .board-foot {
  flex-wrap: wrap;
  justify-content: flex-start;
  column-gap: 1.25rem;
  row-gap: 0;
}
:host .board-legs a {
  color: var(--on-line);
}
:host .platform {
  display: inline-block;
  padding: 0.1rem 0.4rem;
  border: 1.5px solid currentColor;
  border-radius: 5px;
  font: 600 0.95rem/1.2 var(--font-board);
  color: var(--on-line);
}
:host .booking {
  width: 100%;
  color: var(--on-line);
}

/* The stop alarm: impossible to miss. */
:host .alarm {
  position: sticky;
  top: 0.5rem;
  z-index: 45;
  padding: 1rem 1.1rem;
  border-radius: 14px;
  background: var(--amber);
  color: #241b00;
}
:host .alarm-text {
  margin: 0 0 0.6rem;
  font: 600 1.6rem/1.15 var(--font-board);
}
:host .alarm-ok {
  min-height: 3rem;
  padding: 0.5rem 1.1rem;
  font: 600 1.15rem/1 var(--font-board);
  color: #241b00;
  background: #ffffff;
  border: 0;
  border-radius: 10px;
  cursor: pointer;
}
:host .alarm-ok:focus-visible {
  outline-color: #241b00;
}

/* Arrived. */
:host .arrived {
  padding: 1rem 1.1rem;
  border-radius: 14px;
  background: var(--sheet);
  border: 2px solid var(--go);
}
:host .arrived-title {
  margin: 0 0 0.6rem;
  font: 600 1.6rem/1.15 var(--font-board);
}
:host .arrived-actions {
  display: flex;
  gap: 0.5rem;
}

/* The day's timetable, in its own scrolling panel opened at now. */
:host .dep-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
}
:host .now-button {
  min-height: 2.75rem;
  padding: 0 0.9rem;
  font: 600 1rem/1 var(--font-board);
  color: var(--ink);
  background: var(--sheet);
  border: 1.5px solid var(--line);
  border-radius: 999px;
  cursor: pointer;
}
:host .dep-scroll {
  max-height: min(58vh, 34rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  scroll-behavior: smooth;
  border-top: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  background: var(--paper);
}
:host .dep-scroll .dep-list {
  border-top: 0;
}
:host .dep-now-line {
  list-style: none;
  padding: 0.2rem 0.35rem;
  font: 600 0.85rem/1.2 var(--font-ui);
  color: var(--ink);
  background: var(--sheet);
  border-bottom: 1px solid var(--rule);
}
:host .dep-tag {
  display: inline-block;
  padding: 0.05rem 0.35rem;
  border-radius: 4px;
  font: 600 0.85rem/1.2 var(--font-board);
  background: var(--sheet);
  color: var(--ink);
  border: 1px solid var(--rule);
}
:host .dep[aria-pressed='true'] .dep-tag {
  background: transparent;
  color: inherit;
  border-color: currentColor;
}

/* Works ahead. */
:host .works {
  border-left: 4px solid var(--amber);
  padding: 0.2rem 0 0.2rem 0.8rem;
}
:host .works-list {
  margin: 0.3rem 0 0;
  padding: 0;
  list-style: none;
}
:host .works-list li {
  padding: 0.3rem 0;
}
:host .commute-note {
  margin: 0;
  font-size: 0.9rem;
  color: var(--ink-soft);
}
:host .dep-scroll[hidden] { display: none; }
`,J=(e,t)=>e.querySelector(t),oe=60,Y=class extends t{static tagName=`home-page`;query={};#e=[];#t=ee();#n=g();#r=h();#i=null;#a=null;#o;#s=null;#c=null;#l=null;#u=``;#d=!1;#f=!1;#p=null;#m=C();#h=null;#g=``;#_=``;#v=!1;constructor(){super(K,q)}get#y(){return J(this,`station-picker[data-name="from"]`)}get#b(){return J(this,`station-picker[data-name="home"]`)}async init(){J(this,`[data-swap]`).innerHTML=n.swap,J(this,`[data-share]`).innerHTML=n.share,this.#y.value=this.#t.from,this.#b.value=this.#t.home;let e=O(this.query);e&&(this.#r=e,y(e),history.replaceState(null,``,location.pathname)),this.addEventListener(`change`,e=>{e.target instanceof ne&&this.#S()}),this.delegate(`click`,`[data-swap]`,()=>{[this.#y.value,this.#b.value]=[this.#b.value,this.#y.value],this.#S()}),this.delegate(`click`,`[data-depart]`,()=>this.#C()),this.delegate(`click`,`[data-now]`,()=>this.#V(!0)),J(this,`[data-dep-scroll]`).addEventListener(`scroll`,this.#H,{passive:!0}),this.delegate(`click`,`[data-onboard]`,(e,t)=>this.#C(Number(t.dataset.dep))),this.delegate(`click`,`.dep`,(e,t)=>{let n=Number(t.dataset.dep);this.#i=this.#i===n?null:n,this.#L()}),this.delegate(`click`,`[data-clear]`,()=>this.#w()),this.delegate(`click`,`[data-arrived-end]`,()=>this.#w()),this.delegate(`click`,`[data-track]`,()=>this.#s===null?this.#D():this.#O()),this.delegate(`click`,`[data-alarm-ok]`,()=>{J(this,`[data-alarm]`).hidden=!0,navigator.vibrate?.(0)}),this.delegate(`click`,`[data-arrived-send]`,()=>this.#M(`Arrived at ${this.#n?.home??``} 🚆`)),this.delegate(`click`,`[data-send]`,()=>this.#N()),this.delegate(`click`,`[data-share]`,()=>this.#N()),this.delegate(`click`,`[data-how-link]`,e=>{e.preventDefault();let t=J(this,`[data-how]`);t.open=!0,t.scrollIntoView({behavior:`smooth`,block:`start`}),t.querySelector(`summary`).focus({preventScroll:!0})}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,y(null),this.#L()});let t=await _();if(t&&(this.#t=t,this.#y.value=t.from,this.#b.value=t.home),!this.#n&&!e&&this.query.depart!==`1`){let e=i(new Date),t=L(this.#m,e);if(t&&(s(t.from)!==s(this.#t.from)||s(t.to)!==s(this.#t.home))){this.#t={...this.#t,from:t.from,home:t.to},this.#y.value=t.from,this.#b.value=t.to,S(this.#t);let n=J(this,`[data-commute-note]`);n.textContent=`Showing your usual ${e.minutes<720?`morning`:`afternoon and evening`} trip.`,n.hidden=!1}}this.#e=await te(),this.#L(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#C());let r=await p();this.#e=r.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#C(),this.#K(r),this.#L(),this.#G()}connected(){document.addEventListener(`visibilitychange`,this.#T),this.#o=window.setInterval(()=>this.#L(),2e4),addEventListener(`online`,this.#x),addEventListener(`offline`,this.#x)}disconnectedCallback(){this.#O(),document.removeEventListener(`visibilitychange`,this.#T),window.clearInterval(this.#o),removeEventListener(`online`,this.#x),removeEventListener(`offline`,this.#x)}#x=()=>{this.#G(),navigator.onLine&&p().then(e=>{this.#e=e.timetables,this.#K(e),this.#L()})};#S(){J(this,`[data-commute-note]`).hidden=!0,this.#t={...this.#t,from:this.#y.value.trim(),home:this.#b.value.trim()},this.#i=null,S(this.#t),this.#L()}#C(e){let t=i(new Date);this.#n={from:this.#t.from,home:this.#t.home,date:t.date,boardedAt:t.minutes,...e===void 0?{}:{dep:e,onboard:!0}},this.#i=null,this.#l=null,this.#u=``,this.#d=!1,this.#f=!1,v(this.#n);let n=this.#I(this.#n,this.#F(this.#n.from,this.#n.home,t));this.#m=ae(this.#m,{date:t.date,weekday:t.weekday,minutes:t.minutes,from:this.#n.from,to:this.#n.home,...n?{dep:n.journey.dep}:{}}),w(this.#m),this.#L(),J(this,`[data-board]`).scrollIntoView({behavior:`smooth`,block:`nearest`})}#w(){this.#O(),this.#n=null,this.#l=null,this.#d=!1,this.#f=!1,v(null),J(this,`[data-alarm]`).hidden=!0,J(this,`[data-arrived]`).hidden=!0,this.#L()}#T=()=>{document.visibilityState===`visible`&&this.#s!==null&&this.#E()};#E(){navigator.wakeLock?.request(`screen`).then(e=>this.#c=e).catch(()=>{})}#D(){if(!navigator.geolocation)this.#u=`This phone's browser can't share its location.`,this.#L();else{this.#E();try{this.#p??=new AudioContext}catch{}this.#t.alarm!==!1&&`Notification`in window&&Notification.permission==="default"&&Notification.requestPermission().catch(()=>{}),this.#u=`Waiting for your position…`,this.#s=navigator.geolocation.watchPosition(e=>this.#k({lat:e.coords.latitude,lon:e.coords.longitude}),e=>{this.#u=e.code===e.PERMISSION_DENIED?`Location is off for this app. Allow it in your browser settings to follow by GPS.`:`Can't get a position right now.`,e.code===e.PERMISSION_DENIED&&this.#O(!1),this.#L()},{enableHighAccuracy:!0,maximumAge:1e4,timeout:3e4}),this.#L()}}#O(e=!0){this.#s!==null&&navigator.geolocation.clearWatch(this.#s),this.#s=null,this.#c?.release().catch(()=>{}),this.#c=null,this.#l=null,e&&(this.#u=``),this.isConnected&&this.#L()}#k(e){let t=this.#n,n=i(new Date),r=t&&this.#P(t.date,n);if(!t||!r)return;let a=this.#F(t.from,t.home,r.clock),s=this.#I(t,a)?.journey,c=s?P(s,e,r.now):null;if((!c||c.early>5)&&!t.onboard){let n=a.filter(e=>e.dep<=r.now&&r.now-e.dep<=180).map(t=>({j:t,l:P(t,e,r.now)})).filter(e=>e.l!==null&&e.l.early<=5).sort((e,t)=>e.l.delay-t.l.delay)[0];n&&(s=n.j,c=n.l,this.#n={...t,dep:n.j.dep},v(this.#n))}if(!c||!s){this.#l=null,this.#u=s?.path?.some(e=>e.lat!==void 0)?`Not on the line of the ${o(s.dep)} yet.`:`This service's timetable has no map positions, so it can't be followed by GPS.`,this.#L();return}this.#l={...c,dep:s.dep},this.#u=``;let l=this.#t.alarmMinutes??3;this.#t.alarm!==!1&&!this.#d&&(c.minutesLeft<=l||c.kmToGo<2)&&(this.#d=!0,this.#A(t.home,Math.max(0,c.minutesLeft))),!this.#f&&c.kmToGo<.6&&c.minutesLeft<=2&&(this.#f=!0,this.#j(t.home)),this.#L()}#A(e,t){let n=t>0?`${e} is next. About ${$(t)}.`:`${e} is next.`;J(this,`[data-alarm-text]`).textContent=n,J(this,`[data-alarm]`).hidden=!1,navigator.vibrate?.([500,200,500,200,900]);let r=this.#p;if(r&&(r.resume().catch(()=>{}),[0,.45,.9].forEach(e=>{let t=r.createOscillator(),n=r.createGain();t.frequency.value=880,n.gain.setValueAtTime(1e-4,r.currentTime+e),n.gain.exponentialRampToValueAtTime(.4,r.currentTime+e+.02),n.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+e+.35),t.connect(n).connect(r.destination),t.start(r.currentTime+e),t.stop(r.currentTime+e+.4)})),`Notification`in window&&Notification.permission===`granted`){let e={body:n,tag:`stop-alarm`,requireInteraction:!0},t=navigator.serviceWorker?.controller?navigator.serviceWorker.ready:null;(t?t.then(t=>t.showNotification(`Your stop is next`,e)):Promise.reject()).catch(()=>{try{new Notification(`Your stop is next`,e)}catch{}})}}#j(e){J(this,`[data-arrived-title]`).textContent=`Arrived at ${e}?`;let t=J(this,`[data-arrived-text]`),r=J(this,`[data-arrived-send]`),i=this.#t.contactTel?b(this.#t.contactTel,`Arrived at ${e} 🚆`):null;t.hidden=!i,r.hidden=!!i,i&&(t.href=i,t.innerHTML=n.message,t.append(`Text ${this.#t.contactName||`them`}: arrived`)),J(this,`[data-arrived]`).hidden=!1}async#M(e){try{navigator.share?await navigator.share({text:e}):await navigator.clipboard.writeText(e)}catch{}}async#N(){if(!this.#a)return;let{trip:e,est:t}=this.#a,{name:n,includeLink:r}=this.#t,i=r?D(document.baseURI,A(e,t,n)):void 0,a=r?k(e.from,e.home,t,n):m(e.home,t,e.onboard,this.#t.message,this.#t.contactName),o=J(this,`[data-share-status]`),s=e=>{o.textContent=e,o.hidden=!1,window.setTimeout(()=>o.hidden=!0,6e3)};try{if(navigator.share){await navigator.share(i?{text:a,url:i}:{text:a});return}await navigator.clipboard.writeText(i?`${a}\n${i}`:a),s(`Copied. Paste it into a message.`)}catch(e){if(e.name===`AbortError`)return;s(i?`${a} ${i}`:a)}}#P(e,t){return e===t.date?{clock:t,now:t.minutes}:e===ce(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#F(e,t,n){return r(this.#e,e,t,n)}#I(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=e.onboard?0:Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return u(t,e.boardedAt)}#L(){let e=i(new Date),{from:t,home:n}=this.#t,r=f(this.#e.map(e=>e.entry));this.#y.options=r,this.#b.options=r,this.#W(e);let o=this.#F(t,n,e),s=this.#n,c=s&&this.#P(s.date,e);s&&!c&&(this.#n=null,v(null));let l=this.#n&&c?this.#I(this.#n,this.#F(s.from,s.home,c.clock)):null;l&&this.#l&&this.#l.dep===l.journey.dep&&(l={...l,delay:this.#l.delay,eta:this.#l.eta});let u=this.#i===null?void 0:o.find(e=>e.dep===this.#i);this.#i!==null&&!u&&(this.#i=null);let d=a(o,e.minutes,1)[0];this.#h=R(this.#m,t,n,e);let p=o.find(e=>e.dep===this.#h),m=!this.#n&&!u&&p&&p.dep<=e.minutes&&e.minutes-p.dep<=90&&e.minutes<p.arr?p:void 0;this.#v=!!m,this.#R(e),this.#a=this.#n&&l?{trip:this.#n,est:l}:null,this.#z(e,c?.now??e.minutes,l,u??m,d),this.#B(o,e.minutes,l?.journey),this.#U(l,u??m,d)}#R(e){let{from:t,home:n}=this.#t,r=`${t}|${n}|${e.date}|${this.#e.length}`;r!==this.#g&&this.#e.length&&(this.#g=r,window.setTimeout(()=>{let r=G(U(this.#e,t,n,e,14)).slice(0,4),i=J(this,`[data-works]`);J(this,`[data-works-list]`).replaceChildren(...r.map(e=>Object.assign(document.createElement(`li`),{textContent:e.text}))),i.hidden=r.length===0},50))}#z(e,t,n,r,i){let a=this.#n,s=J(this,`[data-board-title]`),c=J(this,`[data-chip]`),l=J(this,`[data-legs]`),u=J(this,`[data-assumption]`);J(this,`[data-clear]`).hidden=!(a&&n)||!!r;let d=J(this,`[data-track]`),f=J(this,`[data-live]`),p=this.#s!==null,m=!!n?.journey.path?.some(e=>e.lat!==void 0);d.hidden=!(a&&n&&!r&&(m||p)),d.textContent=p?`Stop following`:`Follow by GPS`,f.hidden=!(a&&n&&!r&&(p||this.#u)),f.textContent=this.#l?`Following by GPS, near ${this.#l.near}`:this.#u,c.hidden=!0,c.className=`chip`;let h=(e,t,n,r)=>{J(this,`[data-eta]`).textContent=t===void 0?`--:--`:o(t),J(this,`[data-eta-place]`).textContent=e?`at ${n}`:``;let i=t===void 0?0:Math.round(t-r);J(this,`[data-countdown]`).textContent=t===void 0?``:i>0?`in ${$(i)}`:i>-30?`due now`:`arrived`,l.innerHTML=e?se(e):``};if(r){let t=r.dep<e.minutes;s.textContent=this.#v?`On your usual ${o(r.dep)}?`:t?`If you're on the ${o(r.dep)}`:`If you catch the ${o(r.dep)}`,h(r,r.arr,this.#t.home,e.minutes),u.textContent=`The ${o(r.dep)} ${r.mode.toLowerCase()} from ${this.#t.from} is timetabled to reach ${this.#t.home} at ${o(r.arr)}. This assumes it runs on time.`+X(r)+Z(r)}else if(a&&n){let e=n.journey;s.textContent=`On the ${o(e.dep)} ${e.mode.toLowerCase()}`,c.hidden=!1;let r=this.#l&&this.#l.dep===e.dep;n.delay>0?(c.textContent=`${$(n.delay)} late`,c.classList.add(`chip--late`)):(c.textContent=`On time`,c.classList.add(`chip--ontime`)),h(e,n.eta,a.home,t);let i=`the ${o(e.dep)} ${e.mode.toLowerCase()} from ${a.from}`;u.textContent=(r?`Following you by GPS on ${i}: from where you are, it's ${n.delay>0?`running ${$(n.delay)} late`:`on time`}. It's timetabled to reach ${a.home} at ${o(e.arr)}, so you should arrive at ${o(n.eta)}.`:a.onboard?`You said you're on ${i}, so it's taken to be running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`:n.delay>0?`You pressed "Departing now" at ${o(n.boardedAt)}. The last service before then was ${i}, so we've assumed that's yours and it's running ${$(n.delay)} late. It's timetabled to reach ${a.home} at ${o(e.arr)}; add the delay and, all things being equal, you arrive at ${o(n.eta)}.`:`You're on ${i}, running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`)+X(e,n.delay>0)+Z(e)+` On a different service? Tap it in Departures.`}else a&&!n?(s.textContent=`No service found`,h(void 0,void 0,a.home,e.minutes),u.textContent=`No service from ${a.from} to ${a.home} in the last three hours or later today.`,J(this,`[data-clear]`).hidden=!1):i?(s.textContent=`Next ${i.mode.toLowerCase()} ${o(i.dep)}`,h(i,i.arr,this.#t.home,e.minutes),u.textContent=`The next service from ${this.#t.from} leaves at ${o(i.dep)} and is timetabled to reach ${this.#t.home} at ${o(i.arr)}. Press "Departing now" when you leave, or tap the service you're on.`+X(i)+Z(i)):(s.textContent=this.#F(this.#t.from,this.#t.home,e).length?`No more services today`:`No services today`,h(void 0,void 0,this.#t.home,e.minutes),u.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`)}#B(t,n,r){J(this,`[data-dep-title]`).textContent=`Departures to ${this.#t.home}`;let a=J(this,`[data-upcoming]`),s=J(this,`template[data-row]`),l=t.filter(e=>e.dep>=0||n-e.dep<=oe),u=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t},d=[],f=null;for(let t of l){!f&&t.dep>=n&&(f=document.createElement(`li`),f.className=`dep-now-line`,f.dataset.nowLine=``,f.textContent=`Now, ${o(n)}`,d.push(f));let i=s.content.firstElementChild.cloneNode(!0),a=J(i,`.dep`);a.dataset.dep=String(t.dep);let l=this.#i===t.dep||this.#i===null&&r?.dep===t.dep;a.setAttribute(`aria-pressed`,String(l)),t.dep<n&&a.classList.add(`dep-past`),J(i,`.dep-time`).append(u(`Departs `),o(t.dep)),J(i,`.dep-arr`).append(u(`, arrives `),o(t.arr));let p=J(i,`.dep-mid`),m=t.dep<n?`left ${$(n-t.dep)} ago`:`in ${$(t.dep-n)}`,h=c(t);if(p.innerHTML=[t.mode,...h.map(e=>e.mode)].map(e).join(``),this.#h===t.dep){let e=document.createElement(`span`);e.className=`dep-tag`,e.textContent=`your usual`,p.append(e)}let g=document.createElement(`span`);g.textContent=`${$(t.arr-t.dep)}, ${h.length?`change at ${h.map(e=>e.station).join(`, `)}`:`direct`}`+(t.platform?`, platform ${t.platform}`:``)+(t.booking?`, book ahead`:``)+(t.temporary?`, changed timetable`:``);let _=document.createElement(`span`);_.className=`dep-note`,_.textContent=m,p.prepend(u(`, ${t.mode.toLowerCase()}, `)),p.append(g,u(`, `),_),d.push(i)}a.replaceChildren(...d),J(this,`[data-dep-scroll]`).hidden=l.length===0;let p=`${this.#t.from}|${this.#t.home}|${i(new Date).date}`;p!==this.#_&&l.length&&(this.#_=p,this.#V(!1)),this.#H();let m=J(this,`[data-empty]`);m.hidden=l.length>0,m.textContent=this.#e.length?`No services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are loading.`}#V(e){let t=J(this,`[data-dep-scroll]`),n=t.querySelector(`[data-now-line]`),r=n?.previousElementSibling,i=n?(r??n).offsetTop-t.offsetTop:t.scrollHeight;t.scrollTo({top:Math.max(0,i),behavior:e?`smooth`:`instant`})}#H=()=>{let e=J(this,`[data-dep-scroll]`),t=e.querySelector(`[data-now-line]`),n=J(this,`[data-now]`);if(!t){n.hidden=!0;return}let r=t.offsetTop-e.offsetTop-e.scrollTop;n.hidden=r>-t.offsetHeight&&r<e.clientHeight-t.offsetHeight};#U(e,t,r){let i=J(this,`[data-text]`),a=J(this,`[data-send]`),s=J(this,`[data-share]`),c=J(this,`[data-onboard]`),l=J(this,`[data-depart]`);for(let e of[i,a,s,c])e.hidden=!0;l.hidden=!1,l.className=`act act--main`,l.disabled=!this.#e.length;let u=(e,t)=>{e&&(c.hidden=!1,c.dataset.dep=String(e.dep),c.textContent=`I'm on the ${o(e.dep)}`,c.className=t?`act act--main`:`act act--quiet`)};if(t)u(t,!0),l.className=`act act--quiet`;else if(this.#a&&e){l.hidden=!0;let{trip:e,est:t}=this.#a,r=this.#t.contactTel?b(this.#t.contactTel,this.#t.includeLink?`${m(e.home,t,e.onboard,this.#t.message,this.#t.contactName)}\n${D(document.baseURI,A(e,t,this.#t.name))}`:m(e.home,t,e.onboard,this.#t.message,this.#t.contactName)):null;r?(i.href=r,i.innerHTML=n.message,i.append(`Text ${this.#t.contactName||`them`}: ETA ${o(t.eta)}`),i.hidden=!1,s.hidden=!1):(a.hidden=!1,a.innerHTML=n.share,a.append(`Send my ETA ${o(t.eta)}`))}else u(r,!1)}#W(e){let t=J(this,`[data-shared]`),n=this.#r,r=n&&this.#P(n.date,e);if(!n||!r){n&&(this.#r=null,y(null)),t.hidden=!0;return}let i=this.#F(n.from,n.to,r.clock).find(e=>e.dep===n.dep),a=i?Math.max(0,n.boardedAt-i.dep):Math.max(0,n.boardedAt-n.dep),s=i?i.arr+a:n.eta,c=n.name??`They`;J(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,J(this,`[data-shared-eta]`).textContent=o(s),J(this,`[data-shared-place]`).textContent=`at ${n.to} station`;let l=Math.round(s-r.now);J(this,`[data-shared-countdown]`).textContent=l>0?`in ${$(l)}`:l>-30?`should be there by now`:`arrived`,J(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${o(n.boardedAt)} on the ${o(n.dep)} from ${n.from}`+(a>0?`, so it's taken to be running about ${$(a)} late`:`, on time`)+(i&&d(i)?`, ${d(i)}`:``)+`. All things being equal.`+(i?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}async#G(){let e=J(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await x(),n=this.#e.length;e.textContent=n?`Offline. Using the ${n} timetable${n===1?``:`s`} saved on this phone (last checked ${Q(t)}).`:`Offline, and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}async#K(e){let t=e.timetables.length,n=await x();J(this,`[data-status]`).textContent=e.offline?`Offline: ${t} timetable${t===1?``:`s`} saved on this phone.`:`${t} timetable${t===1?``:`s`} on this phone`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+`. Checked ${Q(n)}.`}};function se(t){let n=c(t),r=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`),i=[`<span>${e(t.mode)}</span>`];t.platform&&i.unshift(`<span class="platform">Platform ${r(t.platform)}</span>`);for(let t of n)i.push(`<span>change at ${r(t.station)} for the ${o(t.dep)} ${r(t.mode.toLowerCase())}</span>`,`<span>${e(t.mode)}</span>`);return n.length||i.push(`<span>direct</span>`),t.booking&&i.push(`<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>`),i.join(``)}function X(e,t=!1){let n=c(e);return n.length?` It's not direct: change `+n.map(e=>`at ${e.station} (due ${o(e.arr)}) to the ${o(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(t?`; we've assumed ${n.length>1?`they wait`:`it waits`} for you.`:`.`):``}function Z(e){return e.temporary?` This uses a changed timetable: ${e.source}.`:``}function Q(e){return e?new Date(e).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`}function ce(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function $(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(Y.tagName)||customElements.define(Y.tagName,Y);export{Y as HomeComponent};