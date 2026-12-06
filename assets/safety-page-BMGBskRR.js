import{A as e,V as t,t as n}from"./index-CtTthPH1.js";var r=`<main class="page" id="main">
  <a href="/settings" class="back" data-back></a>
  <h1>App security</h1>
  <p class="lede">
    Is it safe? You shouldn't have to take that on trust, so here's exactly what
    Arrivals is, what it keeps, and how it's checked.
  </p>

  <h2>What you're putting on your phone</h2>
  <ul class="facts">
    <li>
      A web page saved to your home screen: it's
      <strong>not an app download</strong>, and there's nothing to install from
      a store. It runs inside your browser's sandbox, like any website.
    </li>
    <li>
      It can't see your files, photos, messages, contacts list or other apps.
    </li>
    <li>
      To remove it, delete the icon (and, if you like, clear this site's data in
      your browser's settings).
    </li>
  </ul>

  <h2>What it keeps, and where</h2>
  <ul class="facts">
    <li>
      On this phone only: your settings, favourites, your last 200 trips (to
      learn your usual train) and the timetables.
    </li>
    <li>
      There's <strong>no account</strong>, no sign-in, no analytics, no ads and
      no cookies. Nothing you type or do is sent anywhere.
    </li>
    <li>
      The app only ever talks to this site, to fetch itself and timetables. Its
      content security policy blocks any other connection.
    </li>
    <li>
      The site is hosted on GitHub Pages. Like any web host, GitHub sees your IP
      address when the page loads (<a
        href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
        target="_blank"
        rel="noopener"
        >GitHub's privacy statement</a
      >).
    </li>
  </ul>

  <h2>What it asks for, and when</h2>
  <p class="help">
    Nothing is asked for until you use the feature that needs it, and every one
    is optional.
  </p>
  <table class="perms">
    <thead>
      <tr>
        <th scope="col">Permission</th>
        <th scope="col">When and why</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <th scope="row">Location</th>
        <td>
          When you tap <strong>Follow by GPS</strong> on a train: to see where
          the train is and how late. Used on the phone only; it never leaves it.
        </td>
      </tr>
      <tr>
        <th scope="row">Notifications</th>
        <td>
          Also when you tap Follow by GPS, if the stop alarm is on: to alert you
          before your stop.
        </td>
      </tr>
      <tr>
        <th scope="row">Contacts (one)</th>
        <td>
          Only if you tap <strong>Choose from contacts</strong> in Settings
          (Android Chrome): your phone shows its own picker, and the app gets
          only the one name and number you pick.
        </td>
      </tr>
      <tr>
        <th scope="row">Vibration and screen</th>
        <td>
          During a trip you're following: to buzz before your stop and keep the
          screen on. No prompt; they stop when the trip ends.
        </td>
      </tr>
      <tr>
        <th scope="row">Messages and sharing</th>
        <td>
          The text and share buttons open your own Messages app or share sheet
          with the message ready. You press Send.
        </td>
      </tr>
    </tbody>
  </table>

  <h2>How it's built and checked</h2>
  <ul class="facts">
    <li>
      The code is open for anyone to read:
      <a
        href="https://github.com/sholtomaud/vline-arrivals"
        target="_blank"
        rel="noopener"
        >github.com/sholtomaud/vline-arrivals</a
      >
      (MIT licence).
    </li>
    <li>
      The app contains no third-party code: everything in it is built from that
      repository. Build tools are checked against their publishers' signatures
      and kept up to date automatically.
    </li>
    <li>
      It's written with an AI assistant (Claude) and every change goes through a
      reviewed pull request. Automated tests, accessibility checks and
      screenshot checks must pass first.
    </li>
    <li>
      The tests are sealed: a tamper check blocks any change that weakens or
      removes them unless the maintainer approves it, and each re-seal is
      recorded in a public log.
    </li>
  </ul>

  <h2>This version</h2>
  <div class="report" data-report aria-live="polite">
    <p class="help">Loading the build report…</p>
  </div>

  <h2>Licence, liability and support</h2>
  <ul class="facts">
    <li>
      Arrivals is free, open-source software under the MIT licence. It's
      provided as is, <strong>without warranty</strong> of any kind.
    </li>
    <li>
      It's designed to be safe and is checked as described above, but AI tools
      and the ways people attack software keep changing, and no check catches
      everything. You use it at your own risk: its authors accept
      <strong>no liability</strong> for any loss or damage, including a missed
      train or a wrong estimate.
    </li>
    <li>
      There's <strong>no support</strong> service. If something's wrong or you'd
      like something changed, please
      <a
        href="https://github.com/sholtomaud/vline-arrivals/issues"
        target="_blank"
        rel="noopener"
        >raise an issue on GitHub</a
      >. Report security problems privately through
      <a
        href="https://github.com/sholtomaud/vline-arrivals/security/advisories/new"
        target="_blank"
        rel="noopener"
        >GitHub's vulnerability reporting</a
      >.
    </li>
  </ul>
  <details class="licence">
    <summary>The MIT licence in full</summary>
    <div class="licence-text" data-licence></div>
  </details>
</main>
`,i=`:host {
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
:host .unused-platform {
  margin: 0.5rem 0;
  padding: 0 1rem;
  border: 1.5px solid var(--rule);
  border-radius: 0.75rem;
  background: var(--sheet);
}
:host .unused-platform[open] {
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
:host .perms {
  width: 100%;
  border-collapse: collapse;
  margin: 0.25rem 0 0.75rem;
  line-height: 1.45;
}
:host .perms th,
:host .perms td {
  padding: 0.6rem 0.5rem 0.6rem 0;
  text-align: left;
  vertical-align: top;
  border-top: 1px solid var(--rule);
}
:host .perms thead th {
  border-top: 0;
  font-size: 0.85rem;
  color: var(--ink-soft);
}
:host .perms tbody th {
  width: 32%;
  font-weight: 600;
}
:host .report code {
  display: block;
  margin-top: 0.4rem;
  font-size: 0.85rem;
  overflow-wrap: anywhere;
}
:host .report summary {
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  cursor: pointer;
}

:host .licence summary {
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  font-weight: 600;
  cursor: pointer;
}
:host .licence pre {
  margin: 0.25rem 0 0;
  padding: 0.75rem;
  font-size: 0.8rem;
  line-height: 1.45;
  white-space: pre-wrap;
  background: var(--sheet);
  border: 1px solid var(--rule);
  border-radius: 0.5rem;
}
`,a=`MIT License

Copyright (c) 2026 Sholto Maud

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`,o=(e,t)=>{let n=document.createElement(`a`);return n.href=e,n.textContent=t,n.target=`_blank`,n.rel=`noopener`,n},s=class extends t{static tagName=`safety-page`;constructor(){super(r,i)}init(){let e=this.querySelector(`[data-back]`);e.innerHTML=n.back,e.append(`Settings`),this.querySelector(`[data-licence]`).textContent=a.trim().replace(/([^\n])\n(?!\n)/g,`$1 `),this.#e()}async#e(){let t=this.querySelector(`[data-report]`),n;try{let e=await fetch(`safety.json`,{cache:`no-cache`});if(!e.ok)throw Error(String(e.status));n=await e.json()}catch{let e=document.createElement(`p`);e.className=`help`,e.textContent=`The build report isn't available here (it's made when the site is published), or you're offline.`,t.replaceChildren(e);return}let r=new Date(n.builtAt).toLocaleString(`en-AU`,{dateStyle:`medium`,timeStyle:`short`,timeZone:e()}),i=Object.values(n.tests).reduce((e,t)=>e+t,0),a=[[`Built ${r}`,...n.commit&&n.commitUrl?[` from commit `,o(n.commitUrl,n.commit)]:[],...n.buildUrl?[` (`,o(n.buildUrl,`build log`),`)`]:[],`.`],[`${i} automated tests: ${n.tests.unit} unit, ${n.tests.endToEnd} in the browser, ${n.tests.screenshots} screenshot and ${n.tests.scraper} timetable converter tests.`],[`${n.sealedFiles} sealed files`,...n.attestation?[`, last sealed ${new Date(n.attestation.at).toLocaleDateString(`en-AU`,{dateStyle:`medium`,timeZone:e()})} (${n.attestation.verdict}; `,o(`https://github.com/sholtomaud/vline-arrivals/blob/main/PROOF_CHANGELOG.md`,`the log`),`).`]:[`.`]],[n.thirdPartyCodeInApp===0?`No third-party code in the app.`:`${n.thirdPartyCodeInApp} third-party imports in the app.`]],s=document.createElement(`ul`);s.className=`facts`;for(let e of a){let t=document.createElement(`li`);t.append(...e),s.append(t)}if(t.replaceChildren(s),n.contentSecurityPolicy){let e=document.createElement(`details`),r=document.createElement(`summary`);r.textContent=`Content security policy`;let i=document.createElement(`code`);i.textContent=n.contentSecurityPolicy,e.append(r,i),t.append(e)}}};customElements.get(s.tagName)||customElements.define(s.tagName,s);export{s as SafetyPage};