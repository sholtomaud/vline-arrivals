import{n as e,r as t,t as n}from"./index-hx87AdEN.js";import{a as r,c as i,d as a,i as o,l as s,n as c,o as l,r as u,t as d,u as f}from"./eta-service-ayBavKLA.js";import{C as p,S as m,_ as h,b as g,d as _,f as v,g as y,h as b,m as x,n as S,o as C,p as ee,r as w,t as T,u as te,v as ne,w as E,x as D,y as O}from"./favourites-D8U6rdov.js";import{StationPicker as k}from"./station-picker-DYM1fUJQ.js";var A=/^-?\d{1,4}$/,j=/^\d{4}-\d{2}-\d{2}$/;function M(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function re(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!j.test(r??``)||![i,a,o].every(e=>A.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function ie(e,t,n,r){let i=n.journey,a=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=d(i),l=c?` (${c})`:``;return`🚆 ${a} on the ${o(i.dep)} from ${e}${s}${l}. ETA ${t} ${o(n.eta)}, all things being equal.`}function N(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}var ae=2.5;function P(e,t){let n=Math.PI/180,r=(t.lat-e.lat)*n,i=(t.lon-e.lon)*n,a=Math.sin(r/2)**2+Math.cos(e.lat*n)*Math.cos(t.lat*n)*Math.sin(i/2)**2;return 12742*Math.asin(Math.sqrt(a))}var F=e=>e.lat!==void 0&&e.lon!==void 0;function oe(e,t,n){let r=111.32*Math.cos((t.lat+n.lat)/2*(Math.PI/180)),i=110.57,[a,o,s,c,l,u]=[t.lon*r,t.lat*i,n.lon*r,n.lat*i,e.lon*r,e.lat*i],d=s-a,f=c-o,p=d*d+f*f,m=p?Math.max(0,Math.min(1,((l-a)*d+(u-o)*f)/p)):0;return{f:m,km:Math.hypot(l-(a+m*d),u-(o+m*f))}}function se(e,t){let n=null;for(let r of e.path??[]){if(!F(r))continue;let e=P(t,r);(!n||e<n.km)&&(n={name:r.name,km:e})}return n}function I(e,t,n){let r=e.path??[],i=null;for(let e=0;e+1<r.length;e++){let n=r[e],a=r[e+1];if(!F(n)||!F(a))continue;let{f:o,km:s}=oe(t,n,a);(!i||s<i.km-1e-9)&&(i={km:s,t:n.t+o*(a.t-n.t)})}if(!i||i.km>ae)return null;let a=Math.round(n-i.t),o=Math.max(0,a),s=e.arr+o,c=[...r].reverse().find(F);return{delay:o,early:Math.max(0,-a),eta:s,minutesLeft:Math.round(s-n),near:se(e,t)?.name??``,kmToGo:c?P(t,c):NaN}}function L(e,t){return[...e,t].slice(-200)}var R=e=>e<720?`morning`:`later`,z=e=>e<5?`weekday`:`weekend`;function B(e,t){let n=new Map;for(let r of e){if(R(r.minutes)!==R(t.minutes))continue;let e=`${s(r.from)}>${s(r.to)}`,i=n.get(e)??{from:r.from,to:r.to,n:0};i.n++,n.set(e,i)}let r=[...n.values()].sort((e,t)=>t.n-e.n);return!r.length||r[0].n<2||r[0].n===r[1]?.n?null:{from:r[0].from,to:r[0].to}}function V(e,t,n,r){let i=new Map;for(let a of e)a.dep!==void 0&&s(a.from)===s(t)&&s(a.to)===s(n)&&z(a.weekday)===z(r.weekday)&&i.set(a.dep,(i.get(a.dep)??0)+1);let a=[...i.entries()].sort((e,t)=>t[1]-e[1]);return!a.length||a[0][1]<2||a[0][1]===a[1]?.[1]?null:a[0][0]}var H=e=>{let t=[...e].sort((e,t)=>e-t);return t.length?t[Math.floor((t.length-1)/2)]:NaN},U=e=>[e.mode,...c(e).map(e=>e.mode)].some(e=>e.toUpperCase()!==`TRAIN`);function W(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),{date:n.toISOString().slice(0,10),weekday:(n.getUTCDay()+6)%7}}function G(e){return new Date(`${e}T12:00:00Z`).toLocaleDateString(`en-AU`,{weekday:`short`,day:`numeric`,month:`short`,timeZone:`UTC`}).replace(/,/g,``)}function ce(e,t,n,r,i=14){let a=Array.from({length:i},(i,a)=>{let o=W(r.date,a),s=l(e,t,n,{...o,minutes:0}),c=s.length?s.filter(U).length/s.length:0;return{...o,list:s,coachShare:c,typical:H(s.map(e=>e.arr-e.dep))}}),o=e=>{let t=a.filter(t=>z(t.weekday)===z(e)&&t.list.length),n=t.filter(e=>e.coachShare===0);return{typical:H((n.length?n:t).map(e=>e.typical)),byTrain:n.length>0,normallyRuns:t.length>0}},s=[];for(let e of a){let n=o(e.weekday),r=Number.isFinite(e.typical-n.typical)?Math.max(0,Math.round(e.typical-n.typical)):0,i=G(e.date);if(!e.list.length)n.normallyRuns&&s.push(K(e.date,i,`none`,0,`no services`));else if(n.byTrain&&e.coachShare>.5){let n=e.list.filter(U).sort((e,t)=>e.arr-e.dep-(t.arr-t.dep))[0],a=c(n).find(e=>e.mode.toUpperCase()!==`TRAIN`),o=n.mode.toUpperCase()===`TRAIN`?a?.station??t:t,l=r>=5?`, about ${r} min longer`:``;s.push(K(e.date,i,`coach`,r,`coach from ${o}${l}`))}else r>=15&&s.push(K(e.date,i,`longer`,r,`about ${r} min longer than usual`))}return s}function K(e,t,n,r,i){return{date:e,label:t,kind:n,extra:r,what:i,text:`${t}: ${i}`}}function le(e){let t=[];for(let n of e){let e=t.at(-1);e&&e.what===n.what&&W(e.last,1).date===n.date?(e.last=n.date,e.lastLabel=n.label):t.push({...n,last:n.date,lastLabel:n.label})}return t.map(({last:e,lastLabel:t,...n})=>e===n.date?n:{...n,text:`${n.label} to ${t}: ${n.what}`})}function ue(e,t,n=0){let r=e.path;if(!r||r.length<2)return null;let i=c(e),a=r.length-1,l=0,u=[],d=r.map((e,t)=>{let n=t>0&&t<a&&l<i.length&&s(e.name)===s(i[l].station)?i[l++]:void 0;return u.push(n?n.dep:e.t),{name:e.name,t:e.t,x:t/a,kind:t===0||t===a?`end`:n?`change`:`stop`,passed:!1}}),f=[],p=0,m=e.mode,h=0;for(let e of d)e.kind===`change`&&(f.push({x0:p,x1:e.x,mode:m}),p=e.x,m=i[h++].mode);f.push({x0:p,x1:1,mode:m});let g=d.filter(e=>e.kind===`stop`).length,_=g?`${g} stop${g===1?``:`s`} on the way`:`no stops on the way`,v={stops:d,segments:f,summary:`${i.length?`Change at ${de(i.map(e=>e.station))}`:`Direct`}, ${_}`};if(t===void 0)return v;let y=t-n;for(let e of d)e.passed=e.t<=y;if(y<r[0].t)return v.at=0,v.summary=`Leaves ${r[0].name} at ${o(r[0].t+n)}`,v;if(y>=r[a].t)return v.at=1,v.summary=`At ${r[a].name}`,v;let b=0;for(;b<a&&r[b+1].t<=y;)b++;if(y<u[b]){v.at=d[b].x;let e=i.find(e=>s(e.station)===s(d[b].name));return v.summary=e?`Change at ${e.station} for the ${o(e.dep)} ${e.mode.toLowerCase()}`:`At ${d[b].name}`,v.next=d[b+1],v}let x=r[b+1].t-u[b],S=x>0?(y-u[b])/x:1;return v.at=d[b].x+(d[b+1].x-d[b].x)*S,v.next=d[b+1],v.summary=b+1===a?`${d[b+1].name} is next: your stop`:`Next stop ${d[b+1].name}, about ${o(d[b+1].t+n)}`,v}function de(e){return e.length<2?e.join(``):`${e.slice(0,-1).join(`, `)} and ${e[e.length-1]}`}var fe=`<main class="home" id="main">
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
    <h2 class="section-title" id="dep-title" data-dep-title>Departures</h2>
    <p class="hint" id="dep-hint">
      Today's services, from the last one that left. Tap one to see when it gets
      you there.
    </p>
    <div class="dep-panel" data-dep-panel>
      <button
        type="button"
        class="earlier-button"
        data-earlier
        aria-expanded="false"
        aria-controls="dep-earlier"
        hidden
      ></button>
      <ol
        id="dep-earlier"
        class="dep-list dep-list--earlier"
        data-earlier-list
        aria-label="Earlier today"
        hidden
      ></ol>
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

/* The timetable lives in the page; earlier services fold away above it. */
:host .dep-panel {
  border-top: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
}
:host .dep-panel[hidden] {
  display: none;
}
:host .dep-panel .dep-list {
  border-top: 0;
}
:host .earlier-button {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  font: 600 1.05rem/1 var(--font-board);
  color: var(--line);
  background: var(--sheet);
  border: 0;
  border-bottom: 1px solid var(--rule);
  cursor: pointer;
}
:host .earlier-button::before {
  content: '';
  width: 0.5rem;
  height: 0.5rem;
  border-left: 2px solid currentColor;
  border-top: 2px solid currentColor;
  transform: translateY(0.15rem) rotate(45deg);
}
:host .earlier-button[aria-expanded='true']::before {
  transform: translateY(-0.15rem) rotate(225deg);
}
:host .earlier-button[hidden] {
  display: none;
}
@media (prefers-color-scheme: dark) {
  :host .earlier-button {
    color: var(--on-line-soft);
  }
}
`,J=(e,t)=>e.querySelector(t),pe=60,Y=class extends t{static tagName=`home-page`;query={};#e=[];#t=x();#n=ne();#r=b();#i=null;#a=null;#o=null;#s=!1;#c;#l;#u=null;#d=null;#f=null;#p=null;#m=null;#h=``;#g=!1;#_=!1;#v=null;#y=ee();#b=null;#x=``;#S=``;#C=!1;constructor(){super(fe,q)}get#w(){return J(this,`station-picker[data-name="from"]`)}get#T(){return J(this,`station-picker[data-name="home"]`)}async init(){J(this,`[data-swap]`).innerHTML=n.swap,J(this,`[data-share]`).innerHTML=n.share,J(this,`[data-fav-save]`).insertAdjacentHTML(`afterbegin`,n.star),this.#w.value=this.#t.from,this.#T.value=this.#t.home;let e=re(this.query);e&&(this.#r=e,m(e),history.replaceState(null,``,location.pathname)),this.addEventListener(`change`,e=>{e.target instanceof k&&this.#D()}),this.delegate(`click`,`[data-swap]`,()=>{[this.#w.value,this.#T.value]=[this.#T.value,this.#w.value],this.#D()}),this.delegate(`click`,`[data-depart]`,()=>this.#O()),this.delegate(`click`,`[data-fav]`,(e,t)=>{this.#w.value=t.dataset.from??``,this.#T.value=t.dataset.to??``,this.#D()}),this.delegate(`click`,`[data-fav-save]`,()=>this.#J()),this.delegate(`click`,`[data-earlier]`,()=>{this.#s=!this.#s,this.#H()}),this.delegate(`click`,`[data-onboard]`,(e,t)=>this.#O(Number(t.dataset.dep))),this.delegate(`click`,`.dep`,(e,t)=>{let n=Number(t.dataset.dep);this.#i=this.#i===n?null:n,this.#H()}),this.delegate(`click`,`[data-clear]`,()=>this.#k()),this.delegate(`click`,`[data-arrived-end]`,()=>this.#k()),this.delegate(`click`,`[data-track]`,()=>this.#f===null?this.#M():this.#N()),this.delegate(`click`,`[data-alarm-ok]`,()=>{J(this,`[data-alarm]`).hidden=!0,navigator.vibrate?.(0)}),this.delegate(`click`,`[data-arrived-send]`,()=>this.#L(`Arrived at ${this.#n?.home??``} 🚆`)),this.delegate(`click`,`[data-send]`,()=>this.#R()),this.delegate(`click`,`[data-share]`,()=>this.#R()),this.delegate(`click`,`[data-how-link]`,e=>{e.preventDefault();let t=J(this,`[data-how]`);t.open=!0,t.scrollIntoView({behavior:`smooth`,block:`start`}),t.querySelector(`summary`).focus({preventScroll:!0})}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,m(null),this.#H()});let t=await O();t&&(this.#t=t,this.#w.value=t.from,this.#T.value=t.home);let r=T(this.#t.favourites);if(!this.#n&&!e&&this.query.depart!==`1`&&r)this.#t={...this.#t,from:r.from,home:r.to},this.#w.value=r.from,this.#T.value=r.to,D(this.#t);else if(!this.#n&&!e&&this.query.depart!==`1`){let e=i(new Date),t=B(this.#y,e);if(t&&(s(t.from)!==s(this.#t.from)||s(t.to)!==s(this.#t.home))){this.#t={...this.#t,from:t.from,home:t.to},this.#w.value=t.from,this.#T.value=t.to,D(this.#t);let n=J(this,`[data-commute-note]`);n.textContent=`Showing your usual ${e.minutes<720?`morning`:`afternoon and evening`} trip.`,n.hidden=!1}}this.#e=await h(),this.#H(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#O());let a=await E();this.#e=a.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#O(),this.#$(a),this.#H(),this.#Q()}connected(){document.addEventListener(`visibilitychange`,this.#A),this.#c=window.setInterval(()=>this.#H(),2e4),this.#l=window.setInterval(()=>{document.hidden||this.#G()},1e3),addEventListener(`online`,this.#E),addEventListener(`offline`,this.#E)}disconnectedCallback(){this.#N(),document.removeEventListener(`visibilitychange`,this.#A),window.clearInterval(this.#c),window.clearInterval(this.#l),removeEventListener(`online`,this.#E),removeEventListener(`offline`,this.#E)}#E=()=>{this.#Q(),navigator.onLine&&E().then(e=>{this.#e=e.timetables,this.#$(e),this.#H()})};#D(){J(this,`[data-commute-note]`).hidden=!0,this.#t={...this.#t,from:this.#w.value.trim(),home:this.#T.value.trim()},this.#i=null,D(this.#t),this.#H()}#O(e){let t=i(new Date);this.#n={from:this.#t.from,home:this.#t.home,date:t.date,boardedAt:t.minutes,...e===void 0?{}:{dep:e,onboard:!0}},this.#i=null,this.#m=null,this.#d=null,this.#h=``,this.#g=!1,this.#_=!1,p(this.#n);let n=this.#V(this.#n,this.#B(this.#n.from,this.#n.home,t));this.#y=L(this.#y,{date:t.date,weekday:t.weekday,minutes:t.minutes,from:this.#n.from,to:this.#n.home,...n?{dep:n.journey.dep}:{}}),g(this.#y),this.#H(),J(this,`[data-board]`).scrollIntoView({behavior:`smooth`,block:`nearest`})}#k(){this.#N(),this.#n=null,this.#m=null,this.#d=null,this.#g=!1,this.#_=!1,p(null),J(this,`[data-alarm]`).hidden=!0,J(this,`[data-arrived]`).hidden=!0,this.#H()}#A=()=>{document.visibilityState===`visible`&&this.#f!==null&&this.#j()};#j(){navigator.wakeLock?.request(`screen`).then(e=>this.#p=e).catch(()=>{})}#M(){if(!navigator.geolocation)this.#h=`This phone's browser can't share its location.`,this.#H();else{this.#j();try{this.#v??=new AudioContext}catch{}this.#t.alarm!==!1&&`Notification`in window&&Notification.permission==="default"&&Notification.requestPermission().catch(()=>{}),this.#h=`Waiting for your position…`,this.#f=navigator.geolocation.watchPosition(e=>this.#P({lat:e.coords.latitude,lon:e.coords.longitude}),e=>{this.#h=e.code===e.PERMISSION_DENIED?`Location is off for this app. Allow it in your browser settings to follow by GPS.`:`Can't get a position right now.`,e.code===e.PERMISSION_DENIED&&this.#N(!1),this.#H()},{enableHighAccuracy:!0,maximumAge:1e4,timeout:3e4}),this.#H()}}#N(e=!0){this.#f!==null&&navigator.geolocation.clearWatch(this.#f),this.#f=null,this.#p?.release().catch(()=>{}),this.#p=null,this.#m=null,this.#d=null,e&&(this.#h=``),this.isConnected&&this.#H()}#P(e){let t=this.#n,n=i(new Date),r=t&&this.#z(t.date,n);if(!t||!r)return;let a=this.#B(t.from,t.home,r.clock),s=this.#V(t,a)?.journey,c=s?I(s,e,r.now):null;if((!c||c.early>5)&&!t.onboard){let n=a.filter(e=>e.dep<=r.now&&r.now-e.dep<=180).map(t=>({j:t,l:I(t,e,r.now)})).filter(e=>e.l!==null&&e.l.early<=5).sort((e,t)=>e.l.delay-t.l.delay)[0];n&&(s=n.j,c=n.l,this.#n={...t,dep:n.j.dep},p(this.#n))}if(!c||!s){this.#m=null,this.#d=null,this.#h=s?.path?.some(e=>e.lat!==void 0)?`Not on the line of the ${o(s.dep)} yet.`:`This service's timetable has no map positions, so it can't be followed by GPS.`,this.#H();return}this.#m={...c,dep:s.dep},this.#d=Date.now(),this.#h=``;let l=this.#t.alarmMinutes??3;this.#t.alarm!==!1&&!this.#g&&(c.minutesLeft<=l||c.kmToGo<2)&&(this.#g=!0,this.#F(t.home,Math.max(0,c.minutesLeft))),!this.#_&&c.kmToGo<.6&&c.minutesLeft<=2&&(this.#_=!0,this.#I(t.home)),this.#H()}#F(e,t){let n=t>0?`${e} is next. About ${$(t)}.`:`${e} is next.`;J(this,`[data-alarm-text]`).textContent=n,J(this,`[data-alarm]`).hidden=!1,navigator.vibrate?.([500,200,500,200,900]);let r=this.#v;if(r&&(r.resume().catch(()=>{}),[0,.45,.9].forEach(e=>{let t=r.createOscillator(),n=r.createGain();t.frequency.value=880,n.gain.setValueAtTime(1e-4,r.currentTime+e),n.gain.exponentialRampToValueAtTime(.4,r.currentTime+e+.02),n.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+e+.35),t.connect(n).connect(r.destination),t.start(r.currentTime+e),t.stop(r.currentTime+e+.4)})),`Notification`in window&&Notification.permission===`granted`){let e={body:n,tag:`stop-alarm`,requireInteraction:!0},t=navigator.serviceWorker?.controller?navigator.serviceWorker.ready:null;(t?t.then(t=>t.showNotification(`Your stop is next`,e)):Promise.reject()).catch(()=>{try{new Notification(`Your stop is next`,e)}catch{}})}}#I(e){J(this,`[data-arrived-title]`).textContent=`Arrived at ${e}?`;let t=J(this,`[data-arrived-text]`),r=J(this,`[data-arrived-send]`),i=this.#t.contactTel?_(this.#t.contactTel,`Arrived at ${e} 🚆`):null;t.hidden=!i,r.hidden=!!i,i&&(t.href=i,t.innerHTML=n.message,t.append(`Text ${this.#t.contactName||`them`}: arrived`)),J(this,`[data-arrived]`).hidden=!1}async#L(e){try{navigator.share?await navigator.share({text:e}):await navigator.clipboard.writeText(e)}catch{}}async#R(){if(!this.#a){this.#o&&await this.#L(te(this.#t.home,this.#o,i(new Date).minutes,this.#t.message,this.#t.contactName));return}let{trip:e,est:t}=this.#a,{name:n,includeLink:r}=this.#t,a=r?M(document.baseURI,N(e,t,n)):void 0,o=r?ie(e.from,e.home,t,n):v(e.home,t,e.onboard,this.#t.message,this.#t.contactName),s=J(this,`[data-share-status]`),c=e=>{s.textContent=e,s.hidden=!1,window.setTimeout(()=>s.hidden=!0,6e3)};try{if(navigator.share){await navigator.share(a?{text:o,url:a}:{text:o});return}await navigator.clipboard.writeText(a?`${o}\n${a}`:o),c(`Copied. Paste it into a message.`)}catch(e){if(e.name===`AbortError`)return;c(a?`${o} ${a}`:o)}}#z(e,t){return e===t.date?{clock:t,now:t.minutes}:e===ge(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#B(e,t,n){return r(this.#e,e,t,n)}#V(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=e.onboard?0:Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return u(t,e.boardedAt)}#H(){let e=i(new Date),{from:t,home:n}=this.#t,r=f(this.#e.map(e=>e.entry));this.#w.options=r,this.#T.options=r,this.#Z(e),this.#q();let o=this.#B(t,n,e),s=this.#n,c=s&&this.#z(s.date,e);s&&!c&&(this.#n=null,p(null));let l=this.#n&&c?this.#V(this.#n,this.#B(s.from,s.home,c.clock)):null;l&&this.#m&&this.#m.dep===l.journey.dep&&(l={...l,delay:this.#m.delay,eta:this.#m.eta});let u=this.#i===null?void 0:o.find(e=>e.dep===this.#i);this.#i!==null&&!u&&(this.#i=null);let d=a(o,e.minutes,1)[0];this.#b=V(this.#y,t,n,e);let m=o.find(e=>e.dep===this.#b),h=!this.#n&&!u&&m&&m.dep<=e.minutes&&e.minutes-m.dep<=90&&e.minutes<m.arr?m:void 0;this.#C=!!h,this.#U(e),this.#a=this.#n&&l?{trip:this.#n,est:l}:null,this.#W(e,c?.now??e.minutes,l,u??h,d),this.#Y(o,e.minutes,l?.journey),this.#X(l,u??h,d)}#U(e){let{from:t,home:n}=this.#t,r=`${t}|${n}|${e.date}|${this.#e.length}`;r!==this.#x&&this.#e.length&&(this.#x=r,window.setTimeout(()=>{let r=le(ce(this.#e,t,n,e,14)).slice(0,4),i=J(this,`[data-works]`);J(this,`[data-works-list]`).replaceChildren(...r.map(e=>Object.assign(document.createElement(`li`),{textContent:e.text}))),i.hidden=r.length===0},50))}#W(e,t,n,r,i){let a=this.#n,s=J(this,`[data-board-title]`),c=J(this,`[data-chip]`),l=J(this,`[data-legs]`),u=J(this,`[data-assumption]`);J(this,`[data-clear]`).hidden=!(a&&n)||!!r;let d=J(this,`[data-track]`),f=J(this,`[data-live]`),p=this.#f!==null,m=!!n?.journey.path?.some(e=>e.lat!==void 0);d.hidden=!(a&&n&&!r&&(m||p)),d.textContent=p?`Stop following`:`Follow by GPS`,f.hidden=!(a&&n&&!r&&(p||this.#h)),f.textContent=this.#m?`Following by GPS, near ${this.#m.near}`:this.#h,c.hidden=!0,c.className=`chip`;let h=a&&n&&!r&&this.#m?.dep===n.journey.dep;J(this,`[data-updated]`).hidden=!(h&&this.#d);let g=(e,t,n,r,i)=>{J(this,`[data-eta]`).textContent=t===void 0?`--:--`:o(t),J(this,`[data-eta-label]`).hidden=t===void 0,J(this,`[data-eta-place]`).textContent=e?`at ${n}`:``;let a=r+new Date().getSeconds()/60;this.#u=t===void 0?null:Date.now()+(t-a)*6e4,this.#G(),this.#K(e,i&&{now:a,...i}),l.innerHTML=e?me(e):``};if(r){let t=r.dep<e.minutes;s.textContent=this.#C?`On your usual ${o(r.dep)}?`:t?`If you're on the ${o(r.dep)}`:`If you catch the ${o(r.dep)}`,g(r,r.arr,this.#t.home,e.minutes),u.textContent=`The ${o(r.dep)} ${r.mode.toLowerCase()} from ${this.#t.from} is timetabled to reach ${this.#t.home} at ${o(r.arr)}. This assumes it runs on time.`+X(r)+Z(r)}else if(a&&n){let e=n.journey;s.textContent=`On the ${o(e.dep)} ${e.mode.toLowerCase()}`,c.hidden=!1;let r=this.#m&&this.#m.dep===e.dep;n.delay>0?(c.textContent=`${$(n.delay)} late`,c.classList.add(`chip--late`)):(c.textContent=`On time`,c.classList.add(`chip--ontime`)),g(e,n.eta,a.home,t,{delay:n.delay,gps:!!r});let i=`the ${o(e.dep)} ${e.mode.toLowerCase()} from ${a.from}`;u.textContent=(r?`Following you by GPS on ${i}: from where you are, it's ${n.delay>0?`running ${$(n.delay)} late`:`on time`}. It's timetabled to reach ${a.home} at ${o(e.arr)}, so you should arrive at ${o(n.eta)}.`:a.onboard?`You said you're on ${i}, so it's taken to be running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`:n.delay>0?`You pressed "Departing now" at ${o(n.boardedAt)}. The last service before then was ${i}, so we've assumed that's yours and it's running ${$(n.delay)} late. It's timetabled to reach ${a.home} at ${o(e.arr)}; add the delay and, all things being equal, you arrive at ${o(n.eta)}.`:`You're on ${i}, running on time. It's timetabled to reach ${a.home} at ${o(e.arr)}.`)+X(e,n.delay>0)+Z(e)+` On a different service? Tap it in Departures.`}else a&&!n?(s.textContent=`No service found`,g(void 0,void 0,a.home,e.minutes),u.textContent=`No service from ${a.from} to ${a.home} in the last three hours or later today.`,J(this,`[data-clear]`).hidden=!1):i?(s.textContent=`Next ${i.mode.toLowerCase()} ${o(i.dep)}`,g(i,i.arr,this.#t.home,e.minutes),u.textContent=`The next service from ${this.#t.from} leaves at ${o(i.dep)} and is timetabled to reach ${this.#t.home} at ${o(i.arr)}. Press "Departing now" when you leave, or tap the service you're on.`+X(i)+Z(i)):(s.textContent=this.#B(this.#t.from,this.#t.home,e).length?`No more services today`:`No services today`,g(void 0,void 0,this.#t.home,e.minutes),u.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`)}#G(){let e=J(this,`[data-countdown]`),t=J(this,`[data-seconds]`);if(this.#u===null)e.textContent=``,t.textContent=``;else{let n=Math.round((this.#u-Date.now())/1e3),r=Math.floor(n/60),i=String(n%60).padStart(2,`0`);e.textContent=n<=0?n>-1800?`due now`:`arrived`:r===0?`in ${n} s`:`in ${r<60?`${r} min`:`${Math.floor(r/60)} h ${r%60} min`}`,t.textContent=n>0&&r>0?` ${i} s`:``}let n=J(this,`[data-updated]`);!n.hidden&&this.#d&&(n.textContent=`Updated ${he(this.#d)}`,n.classList.toggle(`updated--stale`,Date.now()-this.#d>6e4))}#K(t,n){let r=J(this,`[data-line]`),i=t?ue(t,n?.now,n?.delay??0):null;if(r.hidden=!i,!i||!t){r.replaceChildren();return}let a=(e,t,n)=>{let r=document.createElement(e);return r.className=t,n!==void 0&&(r.textContent=n),r},o=(e,t,n)=>(e.style.setProperty(t,`${(n*100).toFixed(2)}%`),e),s=a(`div`,`line-draw`);s.setAttribute(`aria-hidden`,`true`);let l=i.stops.filter(e=>e.kind===`change`);if(l.length){let e=a(`div`,`line-labels line-labels--top`);for(let t of l)e.append(o(a(`span`,`line-label`,t.name),`--x`,t.x));s.append(e)}let u=a(`div`,`line-rail`);for(let e of i.segments){let t=a(`span`,`line-seg line-seg--${e.mode.toLowerCase()}`);o(t,`--x0`,e.x0),o(t,`--x1`,e.x1),u.append(t)}i.at!==void 0&&u.append(o(a(`span`,`line-done`),`--x1`,i.at));for(let e of i.stops)u.append(o(a(`span`,`line-stop line-stop--${e.kind}${e.passed?` is-passed`:``}`),`--x`,e.x));if(i.at!==void 0){let t=i.segments.find(e=>i.at>=e.x0&&i.at<=e.x1)??i.segments[0],r=a(`span`,`line-train${n?.gps?` line-train--gps`:``}`);r.innerHTML=e(t.mode),u.append(o(r,`--x`,i.at))}s.append(u);let d=a(`div`,`line-labels line-labels--ends`);d.append(a(`span`,`line-end`,i.stops[0].name),a(`span`,`line-end`,i.stops[i.stops.length-1].name)),s.append(d);let f=a(`p`,`line-caption`),p=a(`span`,`line-modes`);p.innerHTML=[t.mode,...c(t).map(e=>e.mode)].map(e).join(``),f.append(p,a(`span`,`sr-only`,`${i.stops[0].name} to ${i.stops[i.stops.length-1].name}: `),a(`span`,``,i.summary+(n?.gps?` (GPS)`:``))),r.replaceChildren(s,f)}#q(){let e=S(this.#t.favourites),t={from:this.#t.from,to:this.#t.home},n=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t};J(this,`[data-fav-list]`).replaceChildren(...e.map(e=>{let r=document.createElement(`button`);r.type=`button`,r.className=`fav`,r.dataset.fav=``,r.dataset.from=e.from,r.dataset.to=e.to,r.setAttribute(`aria-pressed`,String(w([e],t)));let i=document.createElement(`span`);return i.className=`fav-arrow`,i.setAttribute(`aria-hidden`,`true`),i.textContent=`→`,r.append(e.from,i,n(` to `),e.to),r})),J(this,`[data-fav-save]`).setAttribute(`aria-pressed`,String(w(e,t)))}#J(){let e={from:this.#t.from,to:this.#t.home},t=C(this.#t.favourites,e),n=J(this,`[data-commute-note]`);t.full?(n.textContent=`You can keep 3 favourite trips. Remove one in Settings to save this one.`,n.hidden=!1):(n.hidden=!0,this.#t={...this.#t,favourites:t.list},D(this.#t),this.#q())}#Y(t,n,r){J(this,`[data-dep-title]`).textContent=`Departures to ${this.#t.home}`;let i=J(this,`[data-upcoming]`),a=J(this,`template[data-row]`),s=t.filter(e=>e.dep>=0||n-e.dep<=pe),l=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t},u=-1;s.forEach((e,t)=>{e.dep<n&&(u=t)});let d=[],f=[],p=null;for(let[t,i]of s.entries()){!p&&i.dep>=n&&(p=document.createElement(`li`),p.className=`dep-now-line`,p.dataset.nowLine=``,p.textContent=`Now, ${o(n)}`,f.push(p));let s=a.content.firstElementChild.cloneNode(!0),m=J(s,`.dep`);m.dataset.dep=String(i.dep);let h=this.#i===i.dep||this.#i===null&&r?.dep===i.dep;m.setAttribute(`aria-pressed`,String(h)),i.dep<n&&m.classList.add(`dep-past`);let g=(e,t)=>{let n=document.createElement(`span`);n.className=`dep-label`,n.textContent=e;let r=document.createElement(`span`);return r.className=`dep-clock`,r.textContent=o(t),[n,` `,r]};J(s,`.dep-time`).append(...g(`Depart`,i.dep)),J(s,`.dep-arr`).append(l(`, `),...g(`Arrive`,i.arr));let _=J(s,`.dep-mid`),v=i.dep<n?`left ${$(n-i.dep)} ago`:`in ${$(i.dep-n)}`,y=c(i);if(_.innerHTML=[i.mode,...y.map(e=>e.mode)].map(e).join(``),this.#b===i.dep){let e=document.createElement(`span`);e.className=`dep-tag`,e.textContent=`your usual`,_.append(e)}let b=document.createElement(`span`);b.textContent=`${$(i.arr-i.dep)}, ${y.length?`change at ${y.map(e=>e.station).join(`, `)}`:`direct`}`+(i.platform?`, platform ${i.platform}`:``)+(i.booking?`, book ahead`:``)+(i.temporary?`, changed timetable`:``);let x=document.createElement(`span`);x.className=`dep-note`,x.textContent=v,_.prepend(l(`, ${i.mode.toLowerCase()}, `)),_.append(b,l(`, `),x),(t<u?d:f).push(s)}!p&&s.length&&(p=document.createElement(`li`),p.className=`dep-now-line`,p.dataset.nowLine=``,p.textContent=`Now, ${o(n)}`,f.push(p)),i.replaceChildren(...f);let m=`${this.#t.from}|${this.#t.home}`;m!==this.#S&&(this.#S=m,this.#s=!1);let h=J(this,`[data-earlier]`),g=J(this,`[data-earlier-list]`);g.replaceChildren(...this.#s?d:[]),h.hidden=d.length===0,g.hidden=!(this.#s&&d.length),h.setAttribute(`aria-expanded`,String(!g.hidden)),h.textContent=g.hidden?`Show ${d.length} earlier service${d.length===1?``:`s`}`:`Hide earlier services`,J(this,`[data-dep-panel]`).hidden=s.length===0;let _=J(this,`[data-empty]`);_.hidden=s.length>0,_.textContent=this.#e.length?`No services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are loading.`}#X(e,t,r){let i=J(this,`[data-text]`),a=J(this,`[data-send]`),s=J(this,`[data-share]`),c=J(this,`[data-onboard]`),l=J(this,`[data-depart]`);for(let e of[i,a,s,c])e.hidden=!0;this.#o=null;let u=e=>{e&&(this.#o=e,s.hidden=!1)};l.hidden=!1,l.className=`act act--main`,l.disabled=!this.#e.length;let d=(e,t)=>{e&&(c.hidden=!1,c.dataset.dep=String(e.dep),c.textContent=`I'm on the ${o(e.dep)}`,c.className=t?`act act--main`:`act act--quiet`)};if(t)d(t,!0),u(t),l.className=`act act--quiet`;else if(this.#a&&e){l.hidden=!0;let{trip:e,est:t}=this.#a,r=this.#t.contactTel?_(this.#t.contactTel,this.#t.includeLink?`${v(e.home,t,e.onboard,this.#t.message,this.#t.contactName)}\n${M(document.baseURI,N(e,t,this.#t.name))}`:v(e.home,t,e.onboard,this.#t.message,this.#t.contactName)):null;r?(i.href=r,i.innerHTML=n.message,i.append(`Text ${this.#t.contactName||`them`}: ETA ${o(t.eta)}`),i.hidden=!1,s.hidden=!1):(a.hidden=!1,a.innerHTML=n.share,a.append(`Send my ETA ${o(t.eta)}`))}else d(r,!1),u(r)}#Z(e){let t=J(this,`[data-shared]`),n=this.#r,r=n&&this.#z(n.date,e);if(!n||!r){n&&(this.#r=null,m(null)),t.hidden=!0;return}let i=this.#B(n.from,n.to,r.clock).find(e=>e.dep===n.dep),a=i?Math.max(0,n.boardedAt-i.dep):Math.max(0,n.boardedAt-n.dep),s=i?i.arr+a:n.eta,c=n.name??`They`;J(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,J(this,`[data-shared-eta]`).textContent=o(s),J(this,`[data-shared-place]`).textContent=`at ${n.to} station`;let l=Math.round(s-r.now);J(this,`[data-shared-countdown]`).textContent=l>0?`in ${$(l)}`:l>-30?`should be there by now`:`arrived`,J(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${o(n.boardedAt)} on the ${o(n.dep)} from ${n.from}`+(a>0?`, so it's taken to be running about ${$(a)} late`:`, on time`)+(i&&d(i)?`, ${d(i)}`:``)+`. All things being equal.`+(i?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}async#Q(){let e=J(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await y(),n=this.#e.length;e.textContent=n?`Offline. Using the ${n} timetable${n===1?``:`s`} saved on this phone (last checked ${Q(t)}).`:`Offline, and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}async#$(e){let t=e.timetables.length,n=await y();J(this,`[data-status]`).textContent=e.offline?`Offline: ${t} timetable${t===1?``:`s`} saved on this phone.`:`${t} timetable${t===1?``:`s`} on this phone`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+`. Checked ${Q(n)}.`}};function me(e){let t=c(e),n=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`),r=[];e.platform&&r.push(`<span class="platform">Platform ${n(e.platform)}</span>`);for(let e of t)r.push(`<span>change at ${n(e.station)} for the ${o(e.dep)} ${n(e.mode.toLowerCase())}</span>`);return e.booking&&r.push(`<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>`),r.join(``)}function X(e,t=!1){let n=c(e);return n.length?` It's not direct: change `+n.map(e=>`at ${e.station} (due ${o(e.arr)}) to the ${o(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(t?`; we've assumed ${n.length>1?`they wait`:`it waits`} for you.`:`.`):``}function Z(e){return e.temporary?` This uses a changed timetable: ${e.source}.`:``}function he(e){return new Date(e).toLocaleTimeString(`en-AU`,{timeZone:`Australia/Melbourne`,hour:`2-digit`,minute:`2-digit`,second:`2-digit`,hourCycle:`h23`})}function Q(e){return e?new Date(e).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`}function ge(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function $(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(Y.tagName)||customElements.define(Y.tagName,Y);export{Y as HomeComponent};