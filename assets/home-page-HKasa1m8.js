import{n as e,r as t,t as n}from"./index-D6C0SZEV.js";import{a as r,c as i,d as a,i as o,l as s,n as c,o as l,r as u,t as d,u as f}from"./eta-service-ayBavKLA.js";import{C as p,S as m,_ as h,b as g,d as _,f as v,g as y,h as b,m as x,n as S,o as ee,p as te,r as C,t as w,u as T,v as ne,x as E,y as re}from"./favourites-BVRpKo3T.js";import{StationPicker as D}from"./station-picker-BveWoql7.js";var O=/^-?\d{1,4}$/,k=/^\d{4}-\d{2}-\d{2}$/;function A(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function j(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!k.test(r??``)||![i,a,o].every(e=>O.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function ie(e,t,n,r){let i=n.journey,a=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=d(i),l=c?` (${c})`:``;return`🚆 ${a} on the ${o(i.dep)} from ${e}${s}${l}. ETA ${t} ${o(n.eta)}, all things being equal.`}function M(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}var ae=2.5;function N(e,t){let n=Math.PI/180,r=(t.lat-e.lat)*n,i=(t.lon-e.lon)*n,a=Math.sin(r/2)**2+Math.cos(e.lat*n)*Math.cos(t.lat*n)*Math.sin(i/2)**2;return 12742*Math.asin(Math.sqrt(a))}var P=e=>e.lat!==void 0&&e.lon!==void 0;function oe(e,t,n){let r=111.32*Math.cos((t.lat+n.lat)/2*(Math.PI/180)),i=110.57,[a,o,s,c,l,u]=[t.lon*r,t.lat*i,n.lon*r,n.lat*i,e.lon*r,e.lat*i],d=s-a,f=c-o,p=d*d+f*f,m=p?Math.max(0,Math.min(1,((l-a)*d+(u-o)*f)/p)):0;return{f:m,km:Math.hypot(l-(a+m*d),u-(o+m*f))}}function se(e,t){let n=null;for(let r of e.path??[]){if(!P(r))continue;let e=N(t,r);(!n||e<n.km)&&(n={name:r.name,km:e})}return n}function F(e,t,n){let r=e.path??[],i=null;for(let e=0;e+1<r.length;e++){let n=r[e],a=r[e+1];if(!P(n)||!P(a))continue;let{f:o,km:s}=oe(t,n,a);(!i||s<i.km-1e-9)&&(i={km:s,t:n.t+o*(a.t-n.t)})}if(!i||i.km>ae)return null;let a=Math.round(n-i.t),o=Math.max(0,a),s=e.arr+o,c=[...r].reverse().find(P);return{delay:o,early:Math.max(0,-a),eta:s,minutesLeft:Math.round(s-n),near:se(e,t)?.name??``,kmToGo:c?N(t,c):NaN}}function I(e,t){return[...e,t].slice(-200)}var L=e=>e<720?`morning`:`later`,R=e=>e<5?`weekday`:`weekend`;function z(e,t){let n=new Map;for(let r of e){if(L(r.minutes)!==L(t.minutes))continue;let e=`${s(r.from)}>${s(r.to)}`,i=n.get(e)??{from:r.from,to:r.to,n:0};i.n++,n.set(e,i)}let r=[...n.values()].sort((e,t)=>t.n-e.n);return!r.length||r[0].n<2||r[0].n===r[1]?.n?null:{from:r[0].from,to:r[0].to}}function B(e,t,n,r){let i=new Map;for(let a of e)a.dep!==void 0&&s(a.from)===s(t)&&s(a.to)===s(n)&&R(a.weekday)===R(r.weekday)&&i.set(a.dep,(i.get(a.dep)??0)+1);let a=[...i.entries()].sort((e,t)=>t[1]-e[1]);return!a.length||a[0][1]<2||a[0][1]===a[1]?.[1]?null:a[0][0]}var V=e=>{let t=[...e].sort((e,t)=>e-t);return t.length?t[Math.floor((t.length-1)/2)]:NaN},H=e=>[e.mode,...c(e).map(e=>e.mode)].some(e=>e.toUpperCase()!==`TRAIN`);function U(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),{date:n.toISOString().slice(0,10),weekday:(n.getUTCDay()+6)%7}}function W(e){return new Date(`${e}T12:00:00Z`).toLocaleDateString(`en-AU`,{weekday:`short`,day:`numeric`,month:`short`,timeZone:`UTC`}).replace(/,/g,``)}function G(e,t,n,r,i=14){let a=Array.from({length:i},(i,a)=>{let o=U(r.date,a),s=l(e,t,n,{...o,minutes:0}),c=s.length?s.filter(H).length/s.length:0;return{...o,list:s,coachShare:c,typical:V(s.map(e=>e.arr-e.dep))}}),o=e=>{let t=a.filter(t=>R(t.weekday)===R(e)&&t.list.length),n=t.filter(e=>e.coachShare===0);return{typical:V((n.length?n:t).map(e=>e.typical)),byTrain:n.length>0,normallyRuns:t.length>0}},s=[];for(let e of a){let n=o(e.weekday),r=Number.isFinite(e.typical-n.typical)?Math.max(0,Math.round(e.typical-n.typical)):0,i=W(e.date);if(!e.list.length)n.normallyRuns&&s.push(K(e.date,i,`none`,0,`no services`));else if(n.byTrain&&e.coachShare>.5){let n=e.list.filter(H).sort((e,t)=>e.arr-e.dep-(t.arr-t.dep))[0],a=c(n).find(e=>e.mode.toUpperCase()!==`TRAIN`),o=n.mode.toUpperCase()===`TRAIN`?a?.station??t:t,l=r>=5?`, about ${r} min longer`:``;s.push(K(e.date,i,`coach`,r,`coach from ${o}${l}`))}else r>=15&&s.push(K(e.date,i,`longer`,r,`about ${r} min longer than usual`))}return s}function K(e,t,n,r,i){return{date:e,label:t,kind:n,extra:r,what:i,text:`${t}: ${i}`}}function ce(e){let t=[];for(let n of e){let e=t.at(-1);e&&e.what===n.what&&U(e.last,1).date===n.date?(e.last=n.date,e.lastLabel=n.label):t.push({...n,last:n.date,lastLabel:n.label})}return t.map(({last:e,lastLabel:t,...n})=>e===n.date?n:{...n,text:`${n.label} to ${t}: ${n.what}`})}function le(e,t,n=0){let r=e.path;if(!r||r.length<2)return null;let i=c(e),a=r.length-1,l=0,u=[],d=r.map((e,t)=>{let n=t>0&&t<a&&l<i.length&&s(e.name)===s(i[l].station)?i[l++]:void 0;return u.push(n?n.dep:e.t),{name:e.name,t:e.t,x:t/a,kind:t===0||t===a?`end`:n?`change`:`stop`,passed:!1}}),f=[],p=0,m=e.mode,h=0;for(let e of d)e.kind===`change`&&(f.push({x0:p,x1:e.x,mode:m}),p=e.x,m=i[h++].mode);f.push({x0:p,x1:1,mode:m});let g=d.filter(e=>e.kind===`stop`).length,_=g?`${g} stop${g===1?``:`s`} on the way`:`no stops on the way`,v={stops:d,segments:f,summary:`${i.length?`Change at ${ue(i.map(e=>e.station))}`:`Direct`}, ${_}`};if(t===void 0)return v;let y=t-n;for(let e of d)e.passed=e.t<=y;if(y<r[0].t)return v.at=0,v.summary=`Leaves ${r[0].name} at ${o(r[0].t+n)}`,v;if(y>=r[a].t)return v.at=1,v.summary=`At ${r[a].name}`,v;let b=0;for(;b<a&&r[b+1].t<=y;)b++;if(y<u[b]){v.at=d[b].x;let e=i.find(e=>s(e.station)===s(d[b].name));return v.summary=e?`Change at ${e.station} for the ${o(e.dep)} ${e.mode.toLowerCase()}`:`At ${d[b].name}`,v.next=d[b+1],v}let x=r[b+1].t-u[b],S=x>0?(y-u[b])/x:1;return v.at=d[b].x+(d[b+1].x-d[b].x)*S,v.next=d[b+1],v.summary=b+1===a?`${d[b+1].name} is next: your stop`:`Next stop ${d[b+1].name}, about ${o(d[b+1].t+n)}`,v}function ue(e){return e.length<2?e.join(``):`${e.slice(0,-1).join(`, `)} and ${e[e.length-1]}`}var de=`<main class="home" id="main">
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
      <button type="button" class="act act--go" data-arrived-send hidden>
        Send "Arrived"
      </button>
      <button type="button" class="act act--quiet" data-arrived-end>
        End trip
      </button>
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

  <div class="favs" role="group" aria-label="Favourite trips">
    <div class="fav-list" data-fav-list></div>
    <button type="button" class="fav-save" data-fav-save aria-pressed="false">
      <span>Favourite</span>
    </button>
  </div>

  <section class="board" data-board aria-labelledby="board-title">
    <div class="board-head">
      <h2 class="board-title" id="board-title" data-board-title>
        Next service
      </h2>
      <div class="board-status">
        <p class="updated" data-updated hidden></p>
        <p class="chip" data-chip hidden></p>
      </div>
    </div>
    <p class="board-time" aria-live="polite">
      <span class="eta-label" data-eta-label aria-hidden="true">eta</span
      ><span class="sr-only">Arriving </span><span data-eta>--:--</span>
    </p>
    <p class="board-where">
      <span data-eta-place></span> <span data-countdown></span
      ><span class="secs" data-seconds aria-hidden="true"></span>
    </p>
    <div class="line" data-line hidden></div>
    <p class="board-legs" data-legs></p>
    <p class="board-live" data-live hidden></p>
    <div class="board-foot">
      <a href="#how" class="board-link" data-how-link>How we worked this out</a>
      <button type="button" class="board-link" data-track hidden>
        Follow by GPS
      </button>
      <button type="button" class="board-link" data-clear hidden>
        End trip
      </button>
    </div>
  </section>

  <section class="works" data-works hidden aria-labelledby="works-title">
    <h2 class="section-title" id="works-title">Changes to your trip</h2>
    <ul class="works-list" data-works-list></ul>
  </section>

  <section class="departures" aria-labelledby="dep-title">
    <div class="dep-head">
      <h2 class="section-title" id="dep-title" data-dep-title>Departures</h2>
      <button type="button" class="now-button" data-now hidden>
        Back to now
      </button>
    </div>
    <p class="hint" id="dep-hint">
      Today's services. Scroll for earlier and later; tap one to see when it
      gets you there.
    </p>
    <div
      class="dep-scroll"
      data-dep-scroll
      tabindex="0"
      role="region"
      aria-label="Today's departures"
    >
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
      <!-- Disabled until the timetables are loaded (#renderActions). -->
      <button type="button" data-depart class="act act--main" disabled>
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
`,fe=`:host {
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
:host .dep-past .dep-time .dep-clock,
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
:host .dep-scroll[hidden] {
  display: none;
}

/* Favourite trips: one tap to switch. */
:host .favs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: -0.4rem;
}
:host .favs[hidden] {
  display: none;
}
:host .fav-list {
  display: contents;
}
:host .fav,
:host .fav-save {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  min-height: 2.75rem;
  padding: 0.3rem 0.8rem;
  font: 600 1.05rem/1.1 var(--font-board);
  color: var(--line);
  background: var(--sheet);
  border: 1.5px solid var(--rule);
  border-radius: 999px;
  cursor: pointer;
}
:host .fav[aria-pressed='true'] {
  background: var(--line);
  border-color: var(--line);
  color: var(--on-line);
}
:host .fav-arrow {
  opacity: 0.75;
}
:host .fav-save {
  margin-left: auto;
  color: var(--ink-soft);
  border-style: dashed;
}
:host .fav-save .icon {
  width: 20px;
  height: 20px;
}
:host .fav-save[aria-pressed='true'] {
  color: var(--line);
  border-style: solid;
  --star-fill: var(--amber);
}
@media (prefers-color-scheme: dark) {
  :host .fav,
  :host .fav-save[aria-pressed='true'] {
    color: var(--on-line-soft);
  }
}

/* "eta" before the time; the status beside the title. */
:host .board-time {
  display: flex;
  align-items: flex-start;
}
:host .eta-label {
  margin: 0.55rem 0.4rem 0 0;
  font: 600 1.15rem/1 var(--font-board);
  letter-spacing: 0.04em;
  color: var(--on-line-soft);
}
:host .secs {
  font-variant-numeric: tabular-nums;
  color: var(--on-line-soft);
}
:host [data-countdown] {
  font-variant-numeric: tabular-nums;
}
:host .board-status {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.3rem;
}
:host .updated {
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: var(--on-line-soft);
  white-space: nowrap;
}
:host .updated::before {
  content: '';
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: #7ee2a8;
  animation: gps-pulse 2s ease-out infinite;
}
:host .updated--stale::before {
  background: var(--amber);
  animation: none;
}
@keyframes gps-pulse {
  0% {
    box-shadow: 0 0 0 0 rgb(126 226 168 / 0.7);
  }
  100% {
    box-shadow: 0 0 0 0.5rem rgb(126 226 168 / 0);
  }
}

/* The trip as a line, left to right. */
:host .line {
  margin-top: 0.7rem;
}
:host .line[hidden] {
  display: none;
}
:host .line-draw {
  padding: 0 0.5rem;
}
:host .line-labels--top {
  position: relative;
  height: 1.15rem;
}
:host .line-label {
  position: absolute;
  left: var(--x);
  transform: translateX(-50%);
  font: 600 0.95rem/1.15 var(--font-board);
  color: var(--amber);
  white-space: nowrap;
}
:host .line-rail {
  position: relative;
  height: 2rem;
}
:host .line-seg,
:host .line-done {
  position: absolute;
  top: 50%;
  height: 4px;
  transform: translateY(-50%);
  border-radius: 2px;
}
:host .line-seg {
  left: var(--x0);
  width: calc(var(--x1) - var(--x0));
  background: rgb(255 255 255 / 0.4);
}
:host .line-seg--coach {
  background: repeating-linear-gradient(
    90deg,
    rgb(255 255 255 / 0.55) 0 7px,
    transparent 7px 12px
  );
}
:host .line-done {
  left: 0;
  width: var(--x1);
  background: var(--on-line);
}
:host .line-stop {
  position: absolute;
  left: var(--x);
  top: 50%;
  width: 0.6rem;
  height: 0.6rem;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  background: var(--icon-cut);
  border: 2px solid rgb(255 255 255 / 0.8);
}
:host .line-stop--end,
:host .line-stop--change {
  width: 0.9rem;
  height: 0.9rem;
  border-width: 3px;
  border-color: var(--on-line);
}
:host .line-stop--change {
  border-color: var(--amber);
}
:host .line-stop.is-passed {
  background: var(--on-line);
}
:host .line-train {
  position: absolute;
  left: var(--x);
  top: 50%;
  width: 1.9rem;
  height: 1.9rem;
  transform: translate(-50%, -50%);
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--on-line);
  color: var(--line);
  --icon-cut: var(--on-line);
  box-shadow: 0 0 0 3px var(--line);
}
:host .line-train .icon {
  width: 1.2rem;
  height: 1.2rem;
}
:host .line-train--gps {
  animation: train-pulse 2s ease-out infinite;
}
@keyframes train-pulse {
  0% {
    box-shadow:
      0 0 0 3px var(--line),
      0 0 0 3px rgb(126 226 168 / 0.8);
  }
  100% {
    box-shadow:
      0 0 0 3px var(--line),
      0 0 0 0.8rem rgb(126 226 168 / 0);
  }
}
:host .line-labels--ends {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin: 0.1rem -0.5rem 0;
  font: 500 1rem/1.2 var(--font-board);
}
:host .line-end:last-child {
  text-align: right;
}
:host .line-caption {
  margin: 0.45rem 0 0;
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: 0.95rem;
  color: var(--on-line-soft);
}
:host .line-modes {
  display: inline-flex;
  gap: 0.15rem;
}
:host .line-modes .icon {
  width: 20px;
  height: 20px;
}
@media (prefers-reduced-motion: reduce) {
  :host .updated::before,
  :host .line-train--gps {
    animation: none;
  }
}

/* "Depart" and "Arrive" over the times in the timetable. */
:host .dep-label {
  display: block;
  margin-bottom: 0.15rem;
  font: 500 0.85rem/1 var(--font-ui);
  color: var(--ink-soft);
}
:host .dep[aria-pressed='true'] .dep-label {
  color: var(--on-line-soft);
}
:host .dep-clock {
  display: block;
}
`,q=(e,t)=>e.querySelector(t),pe=60,J=class extends t{static tagName=`home-page`;query={};#e=[];#t=te();#n=h();#r=x();#i=null;#a=null;#o;#s;#c=null;#l=null;#u=null;#d=null;#f=null;#p=``;#m=!1;#h=!1;#g=null;#_=v();#v=null;#y=``;#b=``;#x=!1;constructor(){super(de,fe)}get#S(){return q(this,`station-picker[data-name="from"]`)}get#C(){return q(this,`station-picker[data-name="home"]`)}async init(){q(this,`[data-swap]`).innerHTML=n.swap,q(this,`[data-share]`).innerHTML=n.share,q(this,`[data-fav-save]`).insertAdjacentHTML(`afterbegin`,n.star),this.#S.value=this.#t.from,this.#C.value=this.#t.home;let e=j(this.query);e&&(this.#r=e,E(e),history.replaceState(null,``,location.pathname)),this.addEventListener(`change`,e=>{e.target instanceof D&&this.#T()}),this.delegate(`click`,`[data-swap]`,()=>{[this.#S.value,this.#C.value]=[this.#C.value,this.#S.value],this.#T()}),this.delegate(`click`,`[data-depart]`,()=>this.#E()),this.delegate(`click`,`[data-fav]`,(e,t)=>{this.#S.value=t.dataset.from??``,this.#C.value=t.dataset.to??``,this.#T()}),this.delegate(`click`,`[data-fav-save]`,()=>this.#K()),this.delegate(`click`,`[data-now]`,()=>this.#J(!0)),q(this,`[data-dep-scroll]`).addEventListener(`scroll`,this.#Y,{passive:!0}),this.delegate(`click`,`[data-onboard]`,(e,t)=>this.#E(Number(t.dataset.dep))),this.delegate(`click`,`.dep`,(e,t)=>{let n=Number(t.dataset.dep);this.#i=this.#i===n?null:n,this.#B()}),this.delegate(`click`,`[data-clear]`,()=>this.#D()),this.delegate(`click`,`[data-arrived-end]`,()=>this.#D()),this.delegate(`click`,`[data-track]`,()=>this.#u===null?this.#A():this.#j()),this.delegate(`click`,`[data-alarm-ok]`,()=>{q(this,`[data-alarm]`).hidden=!0,navigator.vibrate?.(0)}),this.delegate(`click`,`[data-arrived-send]`,()=>this.#F(`Arrived at ${this.#n?.home??``} 🚆`)),this.delegate(`click`,`[data-send]`,()=>this.#I()),this.delegate(`click`,`[data-share]`,()=>this.#I()),this.delegate(`click`,`[data-how-link]`,e=>{e.preventDefault();let t=q(this,`[data-how]`);t.open=!0,t.scrollIntoView({behavior:`smooth`,block:`start`}),t.querySelector(`summary`).focus({preventScroll:!0})}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,E(null),this.#B()});let t=await ne();t&&(this.#t=t,this.#S.value=t.from,this.#C.value=t.home);let r=w(this.#t.favourites);if(!this.#n&&!e&&this.query.depart!==`1`&&r)this.#t={...this.#t,from:r.from,home:r.to},this.#S.value=r.from,this.#C.value=r.to,g(this.#t);else if(!this.#n&&!e&&this.query.depart!==`1`){let e=i(new Date),t=z(this.#_,e);if(t&&(s(t.from)!==s(this.#t.from)||s(t.to)!==s(this.#t.home))){this.#t={...this.#t,from:t.from,home:t.to},this.#S.value=t.from,this.#C.value=t.to,g(this.#t);let n=q(this,`[data-commute-note]`);n.textContent=`Showing your usual ${e.minutes<720?`morning`:`afternoon and evening`} trip.`,n.hidden=!1}}this.#e=await y(),this.#B(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#E());let a=await p();this.#e=a.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#E(),this.#$(a),this.#B(),this.#Q()}connected(){document.addEventListener(`visibilitychange`,this.#O),this.#o=window.setInterval(()=>this.#B(),2e4),this.#s=window.setInterval(()=>{document.hidden||this.#U()},1e3),addEventListener(`online`,this.#w),addEventListener(`offline`,this.#w)}disconnectedCallback(){this.#j(),document.removeEventListener(`visibilitychange`,this.#O),window.clearInterval(this.#o),window.clearInterval(this.#s),removeEventListener(`online`,this.#w),removeEventListener(`offline`,this.#w)}#w=()=>{this.#Q(),navigator.onLine&&p().then(e=>{this.#e=e.timetables,this.#$(e),this.#B()})};#T(){q(this,`[data-commute-note]`).hidden=!0,this.#t={...this.#t,from:this.#S.value.trim(),home:this.#C.value.trim()},this.#i=null,g(this.#t),this.#B()}#E(e){let t=i(new Date);this.#n={from:this.#t.from,home:this.#t.home,date:t.date,boardedAt:t.minutes,...e===void 0?{}:{dep:e,onboard:!0}},this.#i=null,this.#f=null,this.#l=null,this.#p=``,this.#m=!1,this.#h=!1,m(this.#n);let n=this.#z(this.#n,this.#R(this.#n.from,this.#n.home,t));this.#_=I(this.#_,{date:t.date,weekday:t.weekday,minutes:t.minutes,from:this.#n.from,to:this.#n.home,...n?{dep:n.journey.dep}:{}}),re(this.#_),this.#B(),q(this,`[data-board]`).scrollIntoView({behavior:`smooth`,block:`nearest`})}#D(){this.#j(),this.#n=null,this.#f=null,this.#l=null,this.#m=!1,this.#h=!1,m(null),q(this,`[data-alarm]`).hidden=!0,q(this,`[data-arrived]`).hidden=!0,this.#B()}#O=()=>{document.visibilityState===`visible`&&this.#u!==null&&this.#k()};#k(){navigator.wakeLock?.request(`screen`).then(e=>this.#d=e).catch(()=>{})}#A(){if(!navigator.geolocation)this.#p=`This phone's browser can't share its location.`,this.#B();else{this.#k();try{this.#g??=new AudioContext}catch{}this.#t.alarm!==!1&&`Notification`in window&&Notification.permission==="default"&&Notification.requestPermission().catch(()=>{}),this.#p=`Waiting for your position…`,this.#u=navigator.geolocation.watchPosition(e=>this.#M({lat:e.coords.latitude,lon:e.coords.longitude}),e=>{this.#p=e.code===e.PERMISSION_DENIED?`Location is off for this app. Allow it in your browser settings to follow by GPS.`:`Can't get a position right now.`,e.code===e.PERMISSION_DENIED&&this.#j(!1),this.#B()},{enableHighAccuracy:!0,maximumAge:1e4,timeout:3e4}),this.#B()}}#j(e=!0){this.#u!==null&&navigator.geolocation.clearWatch(this.#u),this.#u=null,this.#d?.release().catch(()=>{}),this.#d=null,this.#f=null,this.#l=null,e&&(this.#p=``),this.isConnected&&this.#B()}#M(e){let t=this.#n,n=i(new Date),r=t&&this.#L(t.date,n);if(!t||!r)return;let a=this.#R(t.from,t.home,r.clock),s=this.#z(t,a)?.journey,c=s?F(s,e,r.now):null;if((!c||c.early>5)&&!t.onboard){let n=a.filter(e=>e.dep<=r.now&&r.now-e.dep<=180).map(t=>({j:t,l:F(t,e,r.now)})).filter(e=>e.l!==null&&e.l.early<=5).sort((e,t)=>e.l.delay-t.l.delay)[0];n&&(s=n.j,c=n.l,this.#n={...t,dep:n.j.dep},m(this.#n))}if(!c||!s){this.#f=null,this.#l=null,this.#p=s?.path?.some(e=>e.lat!==void 0)?`Not on the line of the ${o(s.dep)} yet.`:`This service's timetable has no map positions, so it can't be followed by GPS.`,this.#B();return}this.#f={...c,dep:s.dep},this.#l=Date.now(),this.#p=``;let l=this.#t.alarmMinutes??3;this.#t.alarm!==!1&&!this.#m&&(c.minutesLeft<=l||c.kmToGo<2)&&(this.#m=!0,this.#N(t.home,Math.max(0,c.minutesLeft))),!this.#h&&c.kmToGo<.6&&c.minutesLeft<=2&&(this.#h=!0,this.#P(t.home)),this.#B()}#N(e,t){let n=t>0?`${e} is next. About ${$(t)}.`:`${e} is next.`;q(this,`[data-alarm-text]`).textContent=n,q(this,`[data-alarm]`).hidden=!1,navigator.vibrate?.([500,200,500,200,900]);let r=this.#g;if(r&&(r.resume().catch(()=>{}),[0,.45,.9].forEach(e=>{let t=r.createOscillator(),n=r.createGain();t.frequency.value=880,n.gain.setValueAtTime(1e-4,r.currentTime+e),n.gain.exponentialRampToValueAtTime(.4,r.currentTime+e+.02),n.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+e+.35),t.connect(n).connect(r.destination),t.start(r.currentTime+e),t.stop(r.currentTime+e+.4)})),`Notification`in window&&Notification.permission===`granted`){let e={body:n,tag:`stop-alarm`,requireInteraction:!0},t=navigator.serviceWorker?.controller?navigator.serviceWorker.ready:null;(t?t.then(t=>t.showNotification(`Your stop is next`,e)):Promise.reject()).catch(()=>{try{new Notification(`Your stop is next`,e)}catch{}})}}#P(e){q(this,`[data-arrived-title]`).textContent=`Arrived at ${e}?`;let t=q(this,`[data-arrived-text]`),r=q(this,`[data-arrived-send]`),i=this.#t.contactTel?T(this.#t.contactTel,`Arrived at ${e} 🚆`):null;t.hidden=!i,r.hidden=!!i,i&&(t.href=i,t.innerHTML=n.message,t.append(`Text ${this.#t.contactName||`them`}: arrived`)),q(this,`[data-arrived]`).hidden=!1}async#F(e){try{navigator.share?await navigator.share({text:e}):await navigator.clipboard.writeText(e)}catch{}}async#I(){if(!this.#a)return;let{trip:e,est:t}=this.#a,{name:n,includeLink:r}=this.#t,i=r?A(document.baseURI,M(e,t,n)):void 0,a=r?ie(e.from,e.home,t,n):_(e.home,t,e.onboard,this.#t.message,this.#t.contactName),o=q(this,`[data-share-status]`),s=e=>{o.textContent=e,o.hidden=!1,window.setTimeout(()=>o.hidden=!0,6e3)};try{if(navigator.share){await navigator.share(i?{text:a,url:i}:{text:a});return}await navigator.clipboard.writeText(i?`${a}\n${i}`:a),s(`Copied. Paste it into a message.`)}catch(e){if(e.name===`AbortError`)return;s(i?`${a} ${i}`:a)}}#L(e,t){return e===t.date?{clock:t,now:t.minutes}:e===he(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#R(e,t,n){return r(this.#e,e,t,n)}#z(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=e.onboard?0:Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return u(t,e.boardedAt)}#B(){let e=i(new Date),{from:t,home:n}=this.#t,r=f(this.#e.map(e=>e.entry));this.#S.options=r,this.#C.options=r,this.#Z(e),this.#G();let o=this.#R(t,n,e),s=this.#n,c=s&&this.#L(s.date,e);s&&!c&&(this.#n=null,m(null));let l=this.#n&&c?this.#z(this.#n,this.#R(s.from,s.home,c.clock)):null;l&&this.#f&&this.#f.dep===l.journey.dep&&(l={...l,delay:this.#f.delay,eta:this.#f.eta});let u=this.#i===null?void 0:o.find(e=>e.dep===this.#i);this.#i!==null&&!u&&(this.#i=null);let d=a(o,e.minutes,1)[0];this.#v=B(this.#_,t,n,e);let p=o.find(e=>e.dep===this.#v),h=!this.#n&&!u&&p&&p.dep<=e.minutes&&e.minutes-p.dep<=90&&e.minutes<p.arr?p:void 0;this.#x=!!h,this.#V(e),this.#a=this.#n&&l?{trip:this.#n,est:l}:null,this.#H(e,c?.now??e.minutes,l,u??h,d),this.#q(o,e.minutes,l?.journey),this.#X(l,u??h,d)}#V(e){let{from:t,home:n}=this.#t,r=`${t}|${n}|${e.date}|${this.#e.length}`;r!==this.#y&&this.#e.length&&(this.#y=r,window.setTimeout(()=>{let r=ce(G(this.#e,t,n,e,14)).slice(0,4),i=q(this,`[data-works]`);q(this,`[data-works-list]`).replaceChildren(...r.map(e=>Object.assign(document.createElement(`li`),{textContent:e.text}))),i.hidden=r.length===0},50))}#H(e,t,n,r,i){let a=this.#n,s=q(this,`[data-board-title]`),c=q(this,`[data-chip]`),l=q(this,`[data-legs]`),u=q(this,`[data-assumption]`);q(this,`[data-clear]`).hidden=!(a&&n)||!!r;let d=q(this,`[data-track]`),f=q(this,`[data-live]`),p=this.#u!==null,m=!!n?.journey.path?.some(e=>e.lat!==void 0);d.hidden=!(a&&n&&!r&&(m||p)),d.textContent=p?`Stop following`:`Follow by GPS`,f.hidden=!(a&&n&&!r&&(p||this.#p)),f.textContent=this.#f?`Following by GPS, near ${this.#f.near}`:this.#p,c.hidden=!0,c.className=`chip`;let h=a&&n&&!r&&this.#f?.dep===n.journey.dep;q(this,`[data-updated]`).hidden=!(h&&this.#l);let g=(e,t,n,r,i)=>{q(this,`[data-eta]`).textContent=t===void 0?`--:--`:o(t),q(this,`[data-eta-label]`).hidden=t===void 0,q(this,`[data-eta-place]`).textContent=e?`at ${n}`:``;let a=r+new Date().getSeconds()/60;this.#c=t===void 0?null:Date.now()+(t-a)*6e4,this.#U(),this.#W(e,i&&{now:a,...i}),l.innerHTML=e?Y(e):``};if(r){let t=r.dep<e.minutes;s.textContent=this.#x?`On your usual ${o(r.dep)}?`:t?`If you're on the ${o(r.dep)}`:`If you catch the ${o(r.dep)}`,g(r,r.arr,this.#t.home,e.minutes),u.textContent=`The ${o(r.dep)} ${r.mode.toLowerCase()} from ${this.#t.from} is timetabled to reach ${this.#t.home} at ${o(r.arr)}. This assumes it runs on time.`+X(r)+Z(r)}else if(a&&n){let e=n.journey;s.textContent=`On the ${o(e.dep)} ${e.mode.toLowerCase()}`,c.hidden=!1;let r=this.#f&&this.#f.dep===e.dep;n.delay>0?(c.textContent=`${$(n.delay)} late`,c.classList.add(`chip--late`)):(c.textContent=`On time`,c.classList.add(`chip--ontime`)),g(e,n.eta,a.home,t,{delay:n.delay,gps:!!r});let i=`the ${o(e.dep)} ${e.mode.toLowerCase()} from ${a.from}`;u.textContent=(r?`Following you by GPS on ${i}: from where you are, it's ${n.delay>0?`running ${$(n.delay)} late`:`on time`}. It's timetabled to reach ${a.home} at ${o(e.arr)}, so you should arrive at ${o(n.eta)}.`:a.onboard?`You said you're on ${i}, so it's taken to be running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`:n.delay>0?`You pressed "Departing now" at ${o(n.boardedAt)}. The last service before then was ${i}, so we've assumed that's yours and it's running ${$(n.delay)} late. It's timetabled to reach ${a.home} at ${o(e.arr)}; add the delay and, all things being equal, you arrive at ${o(n.eta)}.`:`You're on ${i}, running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`)+X(e,n.delay>0)+Z(e)+` On a different service? Tap it in Departures.`}else a&&!n?(s.textContent=`No service found`,g(void 0,void 0,a.home,e.minutes),u.textContent=`No service from ${a.from} to ${a.home} in the last three hours or later today.`,q(this,`[data-clear]`).hidden=!1):i?(s.textContent=`Next ${i.mode.toLowerCase()} ${o(i.dep)}`,g(i,i.arr,this.#t.home,e.minutes),u.textContent=`The next service from ${this.#t.from} leaves at ${o(i.dep)} and is timetabled to reach ${this.#t.home} at ${o(i.arr)}. Press "Departing now" when you leave, or tap the service you're on.`+X(i)+Z(i)):(s.textContent=this.#R(this.#t.from,this.#t.home,e).length?`No more services today`:`No services today`,g(void 0,void 0,this.#t.home,e.minutes),u.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`)}#U(){let e=q(this,`[data-countdown]`),t=q(this,`[data-seconds]`);if(this.#c===null)e.textContent=``,t.textContent=``;else{let n=Math.round((this.#c-Date.now())/1e3),r=Math.floor(n/60),i=String(n%60).padStart(2,`0`);e.textContent=n<=0?n>-1800?`due now`:`arrived`:r===0?`in ${n} s`:`in ${r<60?`${r} min`:`${Math.floor(r/60)} h ${r%60} min`}`,t.textContent=n>0&&r>0?` ${i} s`:``}let n=q(this,`[data-updated]`);!n.hidden&&this.#l&&(n.textContent=`Updated ${me(this.#l)}`,n.classList.toggle(`updated--stale`,Date.now()-this.#l>6e4))}#W(t,n){let r=q(this,`[data-line]`),i=t?le(t,n?.now,n?.delay??0):null;if(r.hidden=!i,!i||!t){r.replaceChildren();return}let a=(e,t,n)=>{let r=document.createElement(e);return r.className=t,n!==void 0&&(r.textContent=n),r},o=(e,t,n)=>(e.style.setProperty(t,`${(n*100).toFixed(2)}%`),e),s=a(`div`,`line-draw`);s.setAttribute(`aria-hidden`,`true`);let l=i.stops.filter(e=>e.kind===`change`);if(l.length){let e=a(`div`,`line-labels line-labels--top`);for(let t of l)e.append(o(a(`span`,`line-label`,t.name),`--x`,t.x));s.append(e)}let u=a(`div`,`line-rail`);for(let e of i.segments){let t=a(`span`,`line-seg line-seg--${e.mode.toLowerCase()}`);o(t,`--x0`,e.x0),o(t,`--x1`,e.x1),u.append(t)}i.at!==void 0&&u.append(o(a(`span`,`line-done`),`--x1`,i.at));for(let e of i.stops)u.append(o(a(`span`,`line-stop line-stop--${e.kind}${e.passed?` is-passed`:``}`),`--x`,e.x));if(i.at!==void 0){let t=i.segments.find(e=>i.at>=e.x0&&i.at<=e.x1)??i.segments[0],r=a(`span`,`line-train${n?.gps?` line-train--gps`:``}`);r.innerHTML=e(t.mode),u.append(o(r,`--x`,i.at))}s.append(u);let d=a(`div`,`line-labels line-labels--ends`);d.append(a(`span`,`line-end`,i.stops[0].name),a(`span`,`line-end`,i.stops[i.stops.length-1].name)),s.append(d);let f=a(`p`,`line-caption`),p=a(`span`,`line-modes`);p.innerHTML=[t.mode,...c(t).map(e=>e.mode)].map(e).join(``),f.append(p,a(`span`,`sr-only`,`${i.stops[0].name} to ${i.stops[i.stops.length-1].name}: `),a(`span`,``,i.summary+(n?.gps?` (GPS)`:``))),r.replaceChildren(s,f)}#G(){let e=S(this.#t.favourites),t={from:this.#t.from,to:this.#t.home},n=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t};q(this,`[data-fav-list]`).replaceChildren(...e.map(e=>{let r=document.createElement(`button`);r.type=`button`,r.className=`fav`,r.dataset.fav=``,r.dataset.from=e.from,r.dataset.to=e.to,r.setAttribute(`aria-pressed`,String(C([e],t)));let i=document.createElement(`span`);return i.className=`fav-arrow`,i.setAttribute(`aria-hidden`,`true`),i.textContent=`→`,r.append(e.from,i,n(` to `),e.to),r})),q(this,`[data-fav-save]`).setAttribute(`aria-pressed`,String(C(e,t)))}#K(){let e={from:this.#t.from,to:this.#t.home},t=ee(this.#t.favourites,e),n=q(this,`[data-commute-note]`);t.full?(n.textContent=`You can keep 3 favourite trips. Remove one in Settings to save this one.`,n.hidden=!1):(n.hidden=!0,this.#t={...this.#t,favourites:t.list},g(this.#t),this.#G())}#q(t,n,r){q(this,`[data-dep-title]`).textContent=`Departures to ${this.#t.home}`;let a=q(this,`[data-upcoming]`),s=q(this,`template[data-row]`),l=t.filter(e=>e.dep>=0||n-e.dep<=pe),u=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t},d=[],f=null;for(let t of l){!f&&t.dep>=n&&(f=document.createElement(`li`),f.className=`dep-now-line`,f.dataset.nowLine=``,f.textContent=`Now, ${o(n)}`,d.push(f));let i=s.content.firstElementChild.cloneNode(!0),a=q(i,`.dep`);a.dataset.dep=String(t.dep);let l=this.#i===t.dep||this.#i===null&&r?.dep===t.dep;a.setAttribute(`aria-pressed`,String(l)),t.dep<n&&a.classList.add(`dep-past`);let p=(e,t)=>{let n=document.createElement(`span`);n.className=`dep-label`,n.textContent=e;let r=document.createElement(`span`);return r.className=`dep-clock`,r.textContent=o(t),[n,` `,r]};q(i,`.dep-time`).append(...p(`Depart`,t.dep)),q(i,`.dep-arr`).append(u(`, `),...p(`Arrive`,t.arr));let m=q(i,`.dep-mid`),h=t.dep<n?`left ${$(n-t.dep)} ago`:`in ${$(t.dep-n)}`,g=c(t);if(m.innerHTML=[t.mode,...g.map(e=>e.mode)].map(e).join(``),this.#v===t.dep){let e=document.createElement(`span`);e.className=`dep-tag`,e.textContent=`your usual`,m.append(e)}let _=document.createElement(`span`);_.textContent=`${$(t.arr-t.dep)}, ${g.length?`change at ${g.map(e=>e.station).join(`, `)}`:`direct`}`+(t.platform?`, platform ${t.platform}`:``)+(t.booking?`, book ahead`:``)+(t.temporary?`, changed timetable`:``);let v=document.createElement(`span`);v.className=`dep-note`,v.textContent=h,m.prepend(u(`, ${t.mode.toLowerCase()}, `)),m.append(_,u(`, `),v),d.push(i)}a.replaceChildren(...d),q(this,`[data-dep-scroll]`).hidden=l.length===0;let p=`${this.#t.from}|${this.#t.home}|${i(new Date).date}`;p!==this.#b&&l.length&&(this.#b=p,this.#J(!1)),this.#Y();let m=q(this,`[data-empty]`);m.hidden=l.length>0,m.textContent=this.#e.length?`No services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are loading.`}#J(e){let t=q(this,`[data-dep-scroll]`),n=t.querySelector(`[data-now-line]`),r=n?.previousElementSibling,i=n?(r??n).offsetTop-t.offsetTop:t.scrollHeight;t.scrollTo({top:Math.max(0,i),behavior:e?`smooth`:`instant`})}#Y=()=>{let e=q(this,`[data-dep-scroll]`),t=e.querySelector(`[data-now-line]`),n=q(this,`[data-now]`);if(!t){n.hidden=!0;return}let r=t.offsetTop-e.offsetTop-e.scrollTop;n.hidden=r>-t.offsetHeight&&r<e.clientHeight-t.offsetHeight};#X(e,t,r){let i=q(this,`[data-text]`),a=q(this,`[data-send]`),s=q(this,`[data-share]`),c=q(this,`[data-onboard]`),l=q(this,`[data-depart]`);for(let e of[i,a,s,c])e.hidden=!0;l.hidden=!1,l.className=`act act--main`,l.disabled=!this.#e.length;let u=(e,t)=>{e&&(c.hidden=!1,c.dataset.dep=String(e.dep),c.textContent=`I'm on the ${o(e.dep)}`,c.className=t?`act act--main`:`act act--quiet`)};if(t)u(t,!0),l.className=`act act--quiet`;else if(this.#a&&e){l.hidden=!0;let{trip:e,est:t}=this.#a,r=this.#t.contactTel?T(this.#t.contactTel,this.#t.includeLink?`${_(e.home,t,e.onboard,this.#t.message,this.#t.contactName)}\n${A(document.baseURI,M(e,t,this.#t.name))}`:_(e.home,t,e.onboard,this.#t.message,this.#t.contactName)):null;r?(i.href=r,i.innerHTML=n.message,i.append(`Text ${this.#t.contactName||`them`}: ETA ${o(t.eta)}`),i.hidden=!1,s.hidden=!1):(a.hidden=!1,a.innerHTML=n.share,a.append(`Send my ETA ${o(t.eta)}`))}else u(r,!1)}#Z(e){let t=q(this,`[data-shared]`),n=this.#r,r=n&&this.#L(n.date,e);if(!n||!r){n&&(this.#r=null,E(null)),t.hidden=!0;return}let i=this.#R(n.from,n.to,r.clock).find(e=>e.dep===n.dep),a=i?Math.max(0,n.boardedAt-i.dep):Math.max(0,n.boardedAt-n.dep),s=i?i.arr+a:n.eta,c=n.name??`They`;q(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,q(this,`[data-shared-eta]`).textContent=o(s),q(this,`[data-shared-place]`).textContent=`at ${n.to} station`;let l=Math.round(s-r.now);q(this,`[data-shared-countdown]`).textContent=l>0?`in ${$(l)}`:l>-30?`should be there by now`:`arrived`,q(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${o(n.boardedAt)} on the ${o(n.dep)} from ${n.from}`+(a>0?`, so it's taken to be running about ${$(a)} late`:`, on time`)+(i&&d(i)?`, ${d(i)}`:``)+`. All things being equal.`+(i?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}async#Q(){let e=q(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await b(),n=this.#e.length;e.textContent=n?`Offline. Using the ${n} timetable${n===1?``:`s`} saved on this phone (last checked ${Q(t)}).`:`Offline, and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}async#$(e){let t=e.timetables.length,n=await b();q(this,`[data-status]`).textContent=e.offline?`Offline: ${t} timetable${t===1?``:`s`} saved on this phone.`:`${t} timetable${t===1?``:`s`} on this phone`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+`. Checked ${Q(n)}.`}};function Y(e){let t=c(e),n=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`),r=[];e.platform&&r.push(`<span class="platform">Platform ${n(e.platform)}</span>`);for(let e of t)r.push(`<span>change at ${n(e.station)} for the ${o(e.dep)} ${n(e.mode.toLowerCase())}</span>`);return e.booking&&r.push(`<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>`),r.join(``)}function X(e,t=!1){let n=c(e);return n.length?` It's not direct: change `+n.map(e=>`at ${e.station} (due ${o(e.arr)}) to the ${o(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(t?`; we've assumed ${n.length>1?`they wait`:`it waits`} for you.`:`.`):``}function Z(e){return e.temporary?` This uses a changed timetable: ${e.source}.`:``}function me(e){return new Date(e).toLocaleTimeString(`en-AU`,{timeZone:`Australia/Melbourne`,hour:`2-digit`,minute:`2-digit`,second:`2-digit`,hourCycle:`h23`})}function Q(e){return e?new Date(e).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`}function he(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function $(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(J.tagName)||customElements.define(J.tagName,J);export{J as HomeComponent};