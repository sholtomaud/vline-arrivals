import{n as e,r as t,t as n}from"./index-Co0gnkFI.js";import{a as r,i,l as a,n as o,r as s,s as c,t as l,u}from"./eta-service-cl-TMVY3.js";import{a as d,c as f,d as p,f as m,h,i as g,l as _,m as v,o as y,p as b,s as x,u as S}from"./text-message-C8GdTyxR.js";import{StationPicker as C}from"./station-picker-DwU_OGe6.js";var w=/^-?\d{1,4}$/,T=/^\d{4}-\d{2}-\d{2}$/;function E(e,t){let n=new URL(e);n.search=``,n.hash=``;let r=n.searchParams;return r.set(`trip`,`1`),r.set(`from`,t.from),r.set(`to`,t.to),r.set(`d`,t.date),r.set(`b`,String(t.boardedAt)),r.set(`s`,String(t.dep)),r.set(`e`,String(t.eta)),t.name&&r.set(`n`,t.name),n.toString()}function D(e){if(e.trip!==`1`)return null;let{from:t,to:n,d:r,b:i,s:a,e:o,n:s}=e;if(!t||!n||!T.test(r??``)||![i,a,o].every(e=>w.test(e??``)))return null;let c={from:t.slice(0,60),to:n.slice(0,60),date:r,boardedAt:Number(i),dep:Number(a),eta:Number(o)},l=(s??``).trim().slice(0,30);return l&&(c.name=l),c}function O(e,t,n,r){let a=n.journey,o=r?`${r} is`:`I'm`,s=n.delay>0?`, running about ${n.delay} min late`:`, on time`,c=l(a),u=c?` (${c})`:``;return`🚆 ${o} on the ${i(a.dep)} from ${e}${s}${u}. ETA ${t} ${i(n.eta)}, all things being equal.`}function k(e,t,n){return{from:e.from,to:e.home,date:e.date,boardedAt:e.boardedAt,dep:t.journey.dep,eta:t.eta,...n?{name:n}:{}}}var A=2.5;function j(e,t){let n=Math.PI/180,r=(t.lat-e.lat)*n,i=(t.lon-e.lon)*n,a=Math.sin(r/2)**2+Math.cos(e.lat*n)*Math.cos(t.lat*n)*Math.sin(i/2)**2;return 12742*Math.asin(Math.sqrt(a))}var M=e=>e.lat!==void 0&&e.lon!==void 0;function N(e,t,n){let r=111.32*Math.cos((t.lat+n.lat)/2*(Math.PI/180)),i=110.57,[a,o,s,c,l,u]=[t.lon*r,t.lat*i,n.lon*r,n.lat*i,e.lon*r,e.lat*i],d=s-a,f=c-o,p=d*d+f*f,m=p?Math.max(0,Math.min(1,((l-a)*d+(u-o)*f)/p)):0;return{f:m,km:Math.hypot(l-(a+m*d),u-(o+m*f))}}function P(e,t){let n=null;for(let r of e.path??[]){if(!M(r))continue;let e=j(t,r);(!n||e<n.km)&&(n={name:r.name,km:e})}return n}function F(e,t,n){let r=e.path??[],i=null;for(let e=0;e+1<r.length;e++){let n=r[e],a=r[e+1];if(!M(n)||!M(a))continue;let{f:o,km:s}=N(t,n,a);(!i||s<i.km-1e-9)&&(i={km:s,t:n.t+o*(a.t-n.t)})}if(!i||i.km>A)return null;let a=Math.round(n-i.t),o=Math.max(0,a),s=e.arr+o,c=[...r].reverse().find(M);return{delay:o,early:Math.max(0,-a),eta:s,minutesLeft:Math.round(s-n),near:P(e,t)?.name??``,kmToGo:c?j(t,c):NaN}}var I=`<main class="home" id="main">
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
`,L=`:host {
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
`,R=(e,t)=>e.querySelector(t),z=60,B=class extends t{static tagName=`home-page`;query={};#e=[];#t=y();#n=S();#r=x();#i=null;#a=null;#o;#s=null;#c=null;#l=null;#u=``;#d=!1;#f=!1;#p=null;constructor(){super(I,L)}get#m(){return R(this,`station-picker[data-name="from"]`)}get#h(){return R(this,`station-picker[data-name="home"]`)}async init(){R(this,`[data-swap]`).innerHTML=n.swap,R(this,`[data-share]`).innerHTML=n.share,this.#m.value=this.#t.from,this.#h.value=this.#t.home;let e=D(this.query);e&&(this.#r=e,b(e),history.replaceState(null,``,location.pathname)),this.addEventListener(`change`,e=>{e.target instanceof C&&this.#_()}),this.delegate(`click`,`[data-swap]`,()=>{[this.#m.value,this.#h.value]=[this.#h.value,this.#m.value],this.#_()}),this.delegate(`click`,`[data-depart]`,()=>this.#v()),this.delegate(`click`,`[data-onboard]`,(e,t)=>this.#v(Number(t.dataset.dep))),this.delegate(`click`,`.dep`,(e,t)=>{let n=Number(t.dataset.dep);this.#i=this.#i===n?null:n,this.#M()}),this.delegate(`click`,`[data-clear]`,()=>this.#y()),this.delegate(`click`,`[data-arrived-end]`,()=>this.#y()),this.delegate(`click`,`[data-track]`,()=>this.#s===null?this.#S():this.#C()),this.delegate(`click`,`[data-alarm-ok]`,()=>{R(this,`[data-alarm]`).hidden=!0,navigator.vibrate?.(0)}),this.delegate(`click`,`[data-arrived-send]`,()=>this.#D(`Arrived at ${this.#n?.home??``} 🚆`)),this.delegate(`click`,`[data-send]`,()=>this.#O()),this.delegate(`click`,`[data-share]`,()=>this.#O()),this.delegate(`click`,`[data-how-link]`,e=>{e.preventDefault();let t=R(this,`[data-how]`);t.open=!0,t.scrollIntoView({behavior:`smooth`,block:`start`}),t.querySelector(`summary`).focus({preventScroll:!0})}),this.delegate(`click`,`[data-shared-dismiss]`,()=>{this.#r=null,b(null),this.#M()});let t=await p();t&&(this.#t=t,this.#m.value=t.from,this.#h.value=t.home),this.#e=await _(),this.#M(),this.query.depart===`1`&&(history.replaceState(null,``,location.pathname),this.#e.length&&this.#v());let r=await h();this.#e=r.timetables,this.query.depart===`1`&&!this.#n&&this.#e.length&&this.#v(),this.#R(r),this.#M(),this.#L()}connected(){document.addEventListener(`visibilitychange`,this.#b),this.#o=window.setInterval(()=>this.#M(),2e4),addEventListener(`online`,this.#g),addEventListener(`offline`,this.#g)}disconnectedCallback(){this.#C(),document.removeEventListener(`visibilitychange`,this.#b),window.clearInterval(this.#o),removeEventListener(`online`,this.#g),removeEventListener(`offline`,this.#g)}#g=()=>{this.#L(),navigator.onLine&&h().then(e=>{this.#e=e.timetables,this.#R(e),this.#M()})};#_(){this.#t={...this.#t,from:this.#m.value.trim(),home:this.#h.value.trim()},this.#i=null,m(this.#t),this.#M()}#v(e){let t=c(new Date);this.#n={from:this.#t.from,home:this.#t.home,date:t.date,boardedAt:t.minutes,...e===void 0?{}:{dep:e,onboard:!0}},this.#i=null,this.#l=null,this.#u=``,this.#d=!1,this.#f=!1,v(this.#n),this.#M(),R(this,`[data-board]`).scrollIntoView({behavior:`smooth`,block:`nearest`})}#y(){this.#C(),this.#n=null,this.#l=null,this.#d=!1,this.#f=!1,v(null),R(this,`[data-alarm]`).hidden=!0,R(this,`[data-arrived]`).hidden=!0,this.#M()}#b=()=>{document.visibilityState===`visible`&&this.#s!==null&&this.#x()};#x(){navigator.wakeLock?.request(`screen`).then(e=>this.#c=e).catch(()=>{})}#S(){if(!navigator.geolocation)this.#u=`This phone's browser can't share its location.`,this.#M();else{this.#x();try{this.#p??=new AudioContext}catch{}this.#t.alarm!==!1&&`Notification`in window&&Notification.permission==="default"&&Notification.requestPermission().catch(()=>{}),this.#u=`Waiting for your position…`,this.#s=navigator.geolocation.watchPosition(e=>this.#w({lat:e.coords.latitude,lon:e.coords.longitude}),e=>{this.#u=e.code===e.PERMISSION_DENIED?`Location is off for this app. Allow it in your browser settings to follow by GPS.`:`Can't get a position right now.`,e.code===e.PERMISSION_DENIED&&this.#C(!1),this.#M()},{enableHighAccuracy:!0,maximumAge:1e4,timeout:3e4}),this.#M()}}#C(e=!0){this.#s!==null&&navigator.geolocation.clearWatch(this.#s),this.#s=null,this.#c?.release().catch(()=>{}),this.#c=null,this.#l=null,e&&(this.#u=``),this.isConnected&&this.#M()}#w(e){let t=this.#n,n=c(new Date),r=t&&this.#k(t.date,n);if(!t||!r)return;let a=this.#A(t.from,t.home,r.clock),o=this.#j(t,a)?.journey,s=o?F(o,e,r.now):null;if((!s||s.early>5)&&!t.onboard){let n=a.filter(e=>e.dep<=r.now&&r.now-e.dep<=180).map(t=>({j:t,l:F(t,e,r.now)})).filter(e=>e.l!==null&&e.l.early<=5).sort((e,t)=>e.l.delay-t.l.delay)[0];n&&(o=n.j,s=n.l,this.#n={...t,dep:n.j.dep},v(this.#n))}if(!s||!o){this.#l=null,this.#u=o?.path?.some(e=>e.lat!==void 0)?`Not on the line of the ${i(o.dep)} yet.`:`This service's timetable has no map positions, so it can't be followed by GPS.`,this.#M();return}this.#l={...s,dep:o.dep},this.#u=``;let l=this.#t.alarmMinutes??3;this.#t.alarm!==!1&&!this.#d&&(s.minutesLeft<=l||s.kmToGo<2)&&(this.#d=!0,this.#T(t.home,Math.max(0,s.minutesLeft))),!this.#f&&s.kmToGo<.6&&s.minutesLeft<=2&&(this.#f=!0,this.#E(t.home)),this.#M()}#T(e,t){let n=t>0?`${e} is next. About ${K(t)}.`:`${e} is next.`;R(this,`[data-alarm-text]`).textContent=n,R(this,`[data-alarm]`).hidden=!1,navigator.vibrate?.([500,200,500,200,900]);let r=this.#p;if(r&&(r.resume().catch(()=>{}),[0,.45,.9].forEach(e=>{let t=r.createOscillator(),n=r.createGain();t.frequency.value=880,n.gain.setValueAtTime(1e-4,r.currentTime+e),n.gain.exponentialRampToValueAtTime(.4,r.currentTime+e+.02),n.gain.exponentialRampToValueAtTime(1e-4,r.currentTime+e+.35),t.connect(n).connect(r.destination),t.start(r.currentTime+e),t.stop(r.currentTime+e+.4)})),`Notification`in window&&Notification.permission===`granted`){let e={body:n,tag:`stop-alarm`,requireInteraction:!0},t=navigator.serviceWorker?.controller?navigator.serviceWorker.ready:null;(t?t.then(t=>t.showNotification(`Your stop is next`,e)):Promise.reject()).catch(()=>{try{new Notification(`Your stop is next`,e)}catch{}})}}#E(e){R(this,`[data-arrived-title]`).textContent=`Arrived at ${e}?`;let t=R(this,`[data-arrived-text]`),r=R(this,`[data-arrived-send]`),i=this.#t.contactTel?g(this.#t.contactTel,`Arrived at ${e} 🚆`):null;t.hidden=!i,r.hidden=!!i,i&&(t.href=i,t.innerHTML=n.message,t.append(`Text ${this.#t.contactName||`them`}: arrived`)),R(this,`[data-arrived]`).hidden=!1}async#D(e){try{navigator.share?await navigator.share({text:e}):await navigator.clipboard.writeText(e)}catch{}}async#O(){if(!this.#a)return;let{trip:e,est:t}=this.#a,{name:n,includeLink:r}=this.#t,i=r?E(document.baseURI,k(e,t,n)):void 0,a=r?O(e.from,e.home,t,n):d(e.home,t,e.onboard),o=R(this,`[data-share-status]`),s=e=>{o.textContent=e,o.hidden=!1,window.setTimeout(()=>o.hidden=!0,6e3)};try{if(navigator.share){await navigator.share(i?{text:a,url:i}:{text:a});return}await navigator.clipboard.writeText(i?`${a}\n${i}`:a),s(`Copied. Paste it into a message.`)}catch(e){if(e.name===`AbortError`)return;s(i?`${a} ${i}`:a)}}#k(e,t){return e===t.date?{clock:t,now:t.minutes}:e===G(t.date,-1)&&t.minutes<=360?{clock:{date:e,weekday:(t.weekday+6)%7,minutes:t.minutes+1440},now:t.minutes+1440}:null}#A(e,t,n){return r(this.#e,e,t,n)}#j(e,t){if(e.dep!==void 0){let n=t.find(t=>t.dep===e.dep);if(n){let t=e.onboard?0:Math.max(0,e.boardedAt-n.dep);return{journey:n,delay:t,eta:n.arr+t,boardedAt:e.boardedAt}}}return s(t,e.boardedAt)}#M(){let e=c(new Date),{from:t,home:n}=this.#t,r=a(this.#e.map(e=>e.entry));this.#m.options=r,this.#h.options=r,this.#I(e);let i=this.#A(t,n,e),o=this.#n,s=o&&this.#k(o.date,e);o&&!s&&(this.#n=null,v(null));let l=this.#n&&s?this.#j(this.#n,this.#A(o.from,o.home,s.clock)):null;l&&this.#l&&this.#l.dep===l.journey.dep&&(l={...l,delay:this.#l.delay,eta:this.#l.eta});let d=this.#i===null?void 0:i.find(e=>e.dep===this.#i);this.#i!==null&&!d&&(this.#i=null);let f=u(i,e.minutes,1)[0];this.#a=this.#n&&l?{trip:this.#n,est:l}:null,this.#N(e,s?.now??e.minutes,l,d,f),this.#P(i,e.minutes,l?.journey),this.#F(l,d,f)}#N(e,t,n,r,a){let o=this.#n,s=R(this,`[data-board-title]`),c=R(this,`[data-chip]`),l=R(this,`[data-legs]`),u=R(this,`[data-assumption]`);R(this,`[data-clear]`).hidden=!(o&&n)||!!r;let d=R(this,`[data-track]`),f=R(this,`[data-live]`),p=this.#s!==null,m=!!n?.journey.path?.some(e=>e.lat!==void 0);d.hidden=!(o&&n&&!r&&(m||p)),d.textContent=p?`Stop following`:`Follow by GPS`,f.hidden=!(o&&n&&!r&&(p||this.#u)),f.textContent=this.#l?`Following by GPS, near ${this.#l.near}`:this.#u,c.hidden=!0,c.className=`chip`;let h=(e,t,n,r)=>{R(this,`[data-eta]`).textContent=t===void 0?`--:--`:i(t),R(this,`[data-eta-place]`).textContent=e?`at ${n}`:``;let a=t===void 0?0:Math.round(t-r);R(this,`[data-countdown]`).textContent=t===void 0?``:a>0?`in ${K(a)}`:a>-30?`due now`:`arrived`,l.innerHTML=e?V(e):``};if(r)s.textContent=r.dep<e.minutes?`If you're on the ${i(r.dep)}`:`If you catch the ${i(r.dep)}`,h(r,r.arr,this.#t.home,e.minutes),u.textContent=`The ${i(r.dep)} ${r.mode.toLowerCase()} from ${this.#t.from} is timetabled to reach ${this.#t.home} at ${i(r.arr)}. This assumes it runs on time.`+H(r)+U(r);else if(o&&n){let e=n.journey;s.textContent=`On the ${i(e.dep)} ${e.mode.toLowerCase()}`,c.hidden=!1;let r=this.#l&&this.#l.dep===e.dep;n.delay>0?(c.textContent=`${K(n.delay)} late`,c.classList.add(`chip--late`)):(c.textContent=`On time`,c.classList.add(`chip--ontime`)),h(e,n.eta,o.home,t);let a=`the ${i(e.dep)} ${e.mode.toLowerCase()} from ${o.from}`;u.textContent=(r?`Following you by GPS on ${a}: from where you are, it's ${n.delay>0?`running ${K(n.delay)} late`:`on time`}. It's timetabled to reach ${o.home} at ${i(e.arr)}, so you should arrive at ${i(n.eta)}.`:o.onboard?`You said you're on ${a}, so it's taken to be running on time. It's timetabled to reach ${o.home} at ${i(e.arr)}.`:n.delay>0?`You pressed "Departing now" at ${i(n.boardedAt)}. The last service before then was ${a}, so we've assumed that's yours and it's running ${K(n.delay)} late. It's timetabled to reach ${o.home} at ${i(e.arr)}; add the delay and, all things being equal, you arrive at ${i(n.eta)}.`:`You're on ${a}, running on time. It's timetabled to reach ${o.home} at ${i(e.arr)}.`)+H(e,n.delay>0)+U(e)+` On a different service? Tap it in Departures.`}else o&&!n?(s.textContent=`No service found`,h(void 0,void 0,o.home,e.minutes),u.textContent=`No service from ${o.from} to ${o.home} in the last three hours or later today.`,R(this,`[data-clear]`).hidden=!1):a?(s.textContent=`Next ${a.mode.toLowerCase()} ${i(a.dep)}`,h(a,a.arr,this.#t.home,e.minutes),u.textContent=`The next service from ${this.#t.from} leaves at ${i(a.dep)} and is timetabled to reach ${this.#t.home} at ${i(a.arr)}. Press "Departing now" when you leave, or tap the service you're on.`+H(a)+U(a)):(s.textContent=`No more services today`,h(void 0,void 0,this.#t.home,e.minutes),u.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are still loading.`)}#P(t,n,r){R(this,`[data-dep-title]`).textContent=`Departures to ${this.#t.home}`;let a=R(this,`[data-upcoming]`),s=R(this,`template[data-row]`),c=[...t.filter(e=>e.dep<n&&n-e.dep<=z).slice(-2),...u(t,n,8)];a.replaceChildren(...c.map(t=>{let a=s.content.firstElementChild.cloneNode(!0),c=R(a,`.dep`);c.dataset.dep=String(t.dep);let l=this.#i===t.dep||this.#i===null&&r?.dep===t.dep;c.setAttribute(`aria-pressed`,String(l)),t.dep<n&&c.classList.add(`dep-past`);let u=e=>{let t=document.createElement(`span`);return t.className=`sr-only`,t.textContent=e,t};R(a,`.dep-time`).append(u(`Departs `),i(t.dep)),R(a,`.dep-arr`).append(u(`, arrives `),i(t.arr));let d=R(a,`.dep-mid`),f=t.dep<n?`left ${K(n-t.dep)} ago`:`in ${K(t.dep-n)}`,p=o(t);d.innerHTML=[t.mode,...p.map(e=>e.mode)].map(e).join(``);let m=document.createElement(`span`);m.textContent=`${K(t.arr-t.dep)}, ${p.length?`change at ${p.map(e=>e.station).join(`, `)}`:`direct`}`+(t.platform?`, platform ${t.platform}`:``)+(t.booking?`, book ahead`:``)+(t.temporary?`, changed timetable`:``);let h=document.createElement(`span`);return h.className=`dep-note`,h.textContent=f,d.prepend(u(`, ${t.mode.toLowerCase()}, `)),d.append(m,u(`, `),h),a}));let l=R(this,`[data-empty]`);l.hidden=c.length>0,l.textContent=this.#e.length?`No more services from ${this.#t.from} to ${this.#t.home} today.`:`Timetables are loading.`}#F(e,t,r){let a=R(this,`[data-text]`),o=R(this,`[data-send]`),s=R(this,`[data-share]`),c=R(this,`[data-onboard]`),l=R(this,`[data-depart]`);for(let e of[a,o,s,c])e.hidden=!0;l.hidden=!1,l.className=`act act--main`,l.disabled=!this.#e.length;let u=(e,t)=>{e&&(c.hidden=!1,c.dataset.dep=String(e.dep),c.textContent=`I'm on the ${i(e.dep)}`,c.className=t?`act act--main`:`act act--quiet`)};if(t)u(t,!0),l.className=`act act--quiet`;else if(this.#a&&e){l.hidden=!0;let{trip:e,est:t}=this.#a,r=this.#t.contactTel?g(this.#t.contactTel,this.#t.includeLink?`${d(e.home,t,e.onboard)}\n${E(document.baseURI,k(e,t,this.#t.name))}`:d(e.home,t,e.onboard)):null;r?(a.href=r,a.innerHTML=n.message,a.append(`Text ${this.#t.contactName||`them`}: ETA ${i(t.eta)}`),a.hidden=!1,s.hidden=!1):(o.hidden=!1,o.innerHTML=n.share,o.append(`Send my ETA ${i(t.eta)}`))}else u(r,!1)}#I(e){let t=R(this,`[data-shared]`),n=this.#r,r=n&&this.#k(n.date,e);if(!n||!r){n&&(this.#r=null,b(null)),t.hidden=!0;return}let a=this.#A(n.from,n.to,r.clock).find(e=>e.dep===n.dep),o=a?Math.max(0,n.boardedAt-a.dep):Math.max(0,n.boardedAt-n.dep),s=a?a.arr+o:n.eta,c=n.name??`They`;R(this,`[data-shared-title]`).textContent=n.name?`${n.name}'s trip`:`Shared trip`,R(this,`[data-shared-eta]`).textContent=i(s),R(this,`[data-shared-place]`).textContent=`at ${n.to}`;let u=Math.round(s-r.now);R(this,`[data-shared-countdown]`).textContent=u>0?`in ${K(u)}`:u>-30?`should be there by now`:`arrived`,R(this,`[data-shared-detail]`).textContent=`${c} pressed "departing now" at ${i(n.boardedAt)} on the ${i(n.dep)} from ${n.from}`+(o>0?`, so it's taken to be running about ${K(o)} late`:`, on time`)+(a&&l(a)?`, ${l(a)}`:``)+`. All things being equal.`+(a?``:` (This is their app's estimate; your timetables aren't loaded yet.)`),t.hidden=!1}async#L(){let e=R(this,`[data-offline]`);if(navigator.onLine){e.hidden=!0;return}let t=await f(),n=this.#e.length;e.textContent=n?`Offline. Using the ${n} timetable${n===1?``:`s`} saved on this phone (last checked ${W(t)}).`:`Offline, and no timetables are saved yet. Open the app once with a connection.`,e.hidden=!1}async#R(e){let t=e.timetables.length,n=await f();R(this,`[data-status]`).textContent=e.offline?`Offline: ${t} timetable${t===1?``:`s`} saved on this phone.`:`${t} timetable${t===1?``:`s`} on this phone`+(e.downloaded?`, ${e.downloaded} just updated`:`, all up to date`)+`. Checked ${W(n)}.`}};function V(t){let n=o(t),r=e=>e.replace(/[&<>"]/g,e=>`&#${e.charCodeAt(0)};`),a=[`<span>${e(t.mode)}</span>`];t.platform&&a.unshift(`<span class="platform">Platform ${r(t.platform)}</span>`);for(let t of n)a.push(`<span>change at ${r(t.station)} for the ${i(t.dep)} ${r(t.mode.toLowerCase())}</span>`,`<span>${e(t.mode)}</span>`);return n.length||a.push(`<span>direct</span>`),t.booking&&a.push(`<span class="booking">Book this coach ahead: <a href="tel:1800800007">1800 800 007</a> (V/Line)</span>`),a.join(``)}function H(e,t=!1){let n=o(e);return n.length?` It's not direct: change `+n.map(e=>`at ${e.station} (due ${i(e.arr)}) to the ${i(e.dep)} ${e.mode.toLowerCase()}`).join(`, then `)+(t?`; we've assumed ${n.length>1?`they wait`:`it waits`} for you.`:`.`):``}function U(e){return e.temporary?` This uses a changed timetable: ${e.source}.`:``}function W(e){return e?new Date(e).toLocaleString(`en-AU`,{timeZone:`Australia/Melbourne`,weekday:`short`,day:`numeric`,month:`short`,hour:`numeric`,minute:`2-digit`}):`never`}function G(e,t){let n=new Date(`${e}T12:00:00Z`);return n.setUTCDate(n.getUTCDate()+t),n.toISOString().slice(0,10)}function K(e){let t=Math.round(e);return t<60?`${t} min`:`${Math.floor(t/60)} h ${t%60?`${t%60} min`:``}`.trim()}customElements.get(B.tagName)||customElements.define(B.tagName,B);export{B as HomeComponent};