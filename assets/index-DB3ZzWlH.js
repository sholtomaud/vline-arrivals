const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/home-page-CuDgZar5.js","assets/eta-service-ayBavKLA.js","assets/favourites-BVRpKo3T.js","assets/station-picker-CG98uWqu.js","assets/settings-page-CxVIF-Lh.js"])))=>i.map(i=>d[i]);
var e=Object.defineProperty,t=(t,n)=>{let r=Object.setPrototypeOf({},null);for(var i in t)e(r,i,{get:t[i],enumerable:!0});return n&1||e(r,Symbol.toStringTag,{value:`Module`}),n&2?r:Object.preventExtensions(r)};(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var n=(e,t,n)=>{let r=t.lastIndexOf(`?`),i=e[r===-1||r<t.lastIndexOf(`/`)?t:t.slice(0,r)];return i?typeof i==`function`?i():Promise.resolve(i):new Promise((e,r)=>{(typeof queueMicrotask==`function`?queueMicrotask:setTimeout)(r.bind(null,Error(`Unknown variable dynamic import: `+t+(t.split(`/`).length===n?``:`. Note that variables only represent file names one level deep.`))))})},r=`modulepreload`,i=function(e){return`/vline-arrivals/`+e},a={},o={},s=function(e){return e.pathname.endsWith(`.css`)},c=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},l=function(e,t,n){let l=Promise.resolve();if(t&&t.length>0){let e,u=document.querySelector(`meta[property=csp-nonce]`),d=u?.nonce||u?.getAttribute(`nonce`);function f(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function p(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}l=f(t.map(t=>{t=i(t,n);let l=p(t),u=s(l);return c(a,l.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=u?e.styles:e.all,n=u?o[l.href]:void 0;if(!n&&t.has(l.href))return;let i=document.createElement(`link`);if(i.rel=u?`stylesheet`:r,u||(i.as=`script`),i.crossOrigin=``,i.href=l.href,d&&i.setAttribute(`nonce`,d),n&&delete o[l.href],n?.isConnected?n.replaceWith(i):document.head.appendChild(i),u)return new Promise((e,t)=>{let n=r=>{i.removeEventListener(`load`,n),i.removeEventListener(`error`,n),r.type===`error`?(o[l.href]=i,t(Error(`Unable to preload CSS for ${l}`))):e(r)};i.addEventListener(`load`,n),i.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function u(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return l.then(t=>{for(let e of t||[])e.status===`rejected`&&u(e.reason);return e().catch(u)})},u=class e extends EventTarget{static instance;routes=[];currentPath=``;notFound;constructor(){super(),window.addEventListener(`popstate`,()=>{this.getAppPath()!==this.currentPath&&this.handleRoute()}),document.addEventListener(`click`,e=>this.handleLinkClick(e))}static getInstance(){return e.instance||=new e,e.instance}get baseUrl(){let e=new URL(document.baseURI).pathname;return e.endsWith(`/`)?e:e+`/`}getAppPath(){let{pathname:e,search:t}=window.location,n=this.baseUrl;return(e.startsWith(n)?e.slice(n.length-1):e)+t}registerRoute(e){let t=e.path.startsWith(`/`)?e.path:`/`+e.path,n=[],r=t.replace(/:([^/]+)/g,(e,t)=>(n.push(t),`([^\\/]+)`));this.routes.push({...e,path:t,regex:RegExp(`^${r}$`),paramNames:n})}start(){return this.handleRoute()}navigate(e){return this.go(e.startsWith(`/`)?e:`/`+e,!0)}handleRoute(){return this.go(this.getAppPath(),!1)}async go(e,t){let[n,r=``]=e.split(`?`),i=Object.fromEntries(new URLSearchParams(r)),a=this.findRoute(n),o={path:n,params:a?.params??{},query:i},s=e=>this.baseUrl+e.slice(1),c=await a?.route.beforeEnter?.(o);if(c===!1){!t&&this.currentPath&&window.history.pushState({},``,s(this.currentPath));return}if(typeof c==`string`)return this.navigate(c);let{pathname:l,search:u}=window.location;t&&l+u!==s(e)&&window.history.pushState({},``,s(e)),this.currentPath=e,a?await this.loadComponent(a.route.component,a.params,i):await this.show404(),this.dispatchEvent(new CustomEvent(`navigate`,{detail:o}))}findRoute(e){for(let t of this.routes){let n=e.match(t.regex);if(n){let e={};return t.paramNames.forEach((t,r)=>{e[t]=decodeURIComponent(n[r+1])}),{route:t,params:e}}}return null}async loadComponent(e,t={},n={}){try{await this.render(e,t,n)}catch(t){console.error(`Failed to load component: ${e}`,t),await this.show404()}}async show404(){try{if(this.notFound)return await this.render(this.notFound)}catch(e){console.error(`Failed to load component: ${this.notFound}`,e)}let e=document.querySelector(`#router-outlet`);e&&(e.innerHTML=`<h1>404 - Page Not Found</h1>`)}async render(e,t={},r={}){let i=document.querySelector(`#router-outlet`);if(!i)return;customElements.get(e)||await n(Object.assign({"../../components/home-page/home-page.ts":()=>l(()=>import(`./home-page-CuDgZar5.js`),__vite__mapDeps([0,1,2,3])),"../../components/nav-page/nav-page.ts":()=>l(()=>Promise.resolve().then(()=>w),void 0),"../../components/not-found-page/not-found-page.ts":()=>l(()=>import(`./not-found-page-BLsKcAT6.js`),[]),"../../components/settings-page/settings-page.ts":()=>l(()=>import(`./settings-page-CxVIF-Lh.js`),__vite__mapDeps([4,2,1])),"../../components/station-picker/station-picker.ts":()=>l(()=>import(`./station-picker-CG98uWqu.js`),__vite__mapDeps([3,1]))}),`../../components/${e}/${e}.ts`,5);let a=document.createElement(e);Object.assign(a,t),a.params=t,a.query=r,i.replaceChildren(a)}handleLinkClick(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;let t=e.target.closest(`a[href]`);if(!t||t.hasAttribute(`target`)||t.hasAttribute(`download`))return;let n=t.getAttribute(`href`);n.startsWith(`#`)?(e.preventDefault(),window.location.hash=n):n.startsWith(`/`)&&!n.startsWith(`//`)&&(e.preventDefault(),this.navigate(n))}},d=class extends HTMLElement{template;constructor(e,t){super();let n=this.tagName.toLowerCase(),r=t.replace(/:host/g,n);this.template=document.createElement(`template`),this.template.innerHTML=`<style>${r}</style>${e}`}#e=!1;connectedCallback(){this.#e||(this.#e=!0,this.replaceChildren(this.template.content.cloneNode(!0)),this.init()),this.connected()}init(){}connected(){}delegate(e,t,n){this.addEventListener(e,e=>{if(!(e.target instanceof Element))return;let r=e.target.closest(t);r&&this.contains(r)&&n.call(this,e,r)})}},f=class extends EventTarget{state;constructor(e){super(),this.state={...e}}getState(){return{...this.state}}setState(e){this.state={...this.state,...e},this.dispatchEvent(new CustomEvent(`change`,{detail:this.getState()}))}},p=()=>matchMedia(`(display-mode: standalone)`).matches||navigator.standalone===!0,m=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform===`MacIntel`&&navigator.maxTouchPoints>1,h=null,g=new f({mode:p()?`installed`:m()?`ios`:`none`});function _(){addEventListener(`beforeinstallprompt`,e=>{e.preventDefault(),h=e,g.setState({mode:`prompt`})}),addEventListener(`appinstalled`,()=>{h=null,g.setState({mode:`installed`})})}async function v(){if(!h)return!1;await h.prompt();let{outcome:e}=await h.userChoice;return h=null,g.setState({mode:e===`accepted`?`installed`:`none`}),e===`accepted`}var y=(e,t=`icon`)=>`<svg class="${t}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">${e}</svg>`,b={train:y(`<rect x="5" y="2.5" width="14" height="15" rx="3.5" fill="currentColor"/><rect x="7.5" y="5" width="9" height="5" rx="1" fill="var(--icon-cut, #fff)"/><circle cx="8.8" cy="13.6" r="1.3" fill="var(--icon-cut, #fff)"/><circle cx="15.2" cy="13.6" r="1.3" fill="var(--icon-cut, #fff)"/><path d="M8 18.5 5.5 22M16 18.5l2.5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`),coach:y(`<rect x="2" y="4" width="20" height="13" rx="3" fill="currentColor"/><rect x="4.5" y="6.5" width="10" height="4.5" rx="1" fill="var(--icon-cut, #fff)"/><rect x="16" y="6.5" width="3.5" height="7" rx="1" fill="var(--icon-cut, #fff)"/><circle cx="7" cy="18.5" r="2" fill="currentColor"/><circle cx="17" cy="18.5" r="2" fill="currentColor"/>`),swap:y(`<path d="M8 4v15M8 4 4.5 7.5M8 4l3.5 3.5M16 20V5M16 20l-3.5-3.5M16 20l3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`),message:y(`<path d="M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17H10l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 5Z" fill="currentColor"/>`),share:y(`<path d="M12 3v12M12 3 8 7M12 3l4 4M6 11H5v9h14v-9h-1" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`),settings:y(`<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm8.5 3.5-.1-1.2 2-1.6-2-3.4-2.4.8a8 8 0 0 0-2-1.2L15.5 3h-4l-.5 2.4a8 8 0 0 0-2 1.2l-2.4-.8-2 3.4 2 1.6a8 8 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-.8a8 8 0 0 0 2 1.2l.5 2.4h4l.5-2.4a8 8 0 0 0 2-1.2l2.4.8 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z" fill="currentColor"/>`),star:y(`<path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="var(--star-fill, none)"/>`),back:y(`<path d="M15 5 8 12l7 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`)},x=e=>e.toUpperCase()===`TRAIN`?b.train:b.coach,S=`<header class="nav">
  <div class="nav-inner">
    <a href="/" class="brand">
      <img src="favicon.svg" alt="" width="28" height="28" />
      <span>V/Line Arrivals</span>
    </a>
    <div class="nav-actions">
      <button type="button" data-install class="install" hidden>
        Install app
      </button>
      <a
        href="/settings"
        class="settings"
        data-settings
        aria-label="Settings"
      ></a>
    </div>
  </div>
  <p data-ios-hint class="ios-hint" hidden>
    Install on iPhone: tap <strong>Share</strong>
    <span aria-hidden="true">⎋</span> then <strong>Add to Home Screen</strong>.
    <button type="button" data-dismiss class="dismiss" aria-label="Dismiss">
      ✕
    </button>
  </p>
</header>
`,C=`:host {
  display: block;
  position: sticky;
  top: 0;
  z-index: 50;
}
:host .nav {
  background: var(--line);
  color: #fff;
  /* The installed app draws under the iOS status bar (black-translucent). */
  padding-top: env(safe-area-inset-top);
}
:host .nav-inner {
  max-width: 36rem;
  margin: 0 auto;
  height: 3.25rem;
  padding: 0 max(1rem, env(safe-area-inset-right)) 0
    max(1rem, env(safe-area-inset-left));
  display: flex;
  align-items: center;
  justify-content: space-between;
}
:host .brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 2.75rem;
  font: 600 1.3rem/1 var(--font-board);
  color: #ffffff;
  text-decoration: none;
}
:host .nav-actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}
:host .settings {
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  color: #ffffff;
  border-radius: 999px;
}
:host .settings .icon {
  width: 24px;
  height: 24px;
}
:host .nav :focus-visible {
  outline-color: #ffffff;
}
:host .brand img {
  border-radius: 7px;
  box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.5);
}
:host .install {
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.45rem 0.9rem;
  min-height: 2.25rem;
  border-radius: 999px;
  background: #fff;
  color: var(--line);
  border: 0;
  cursor: pointer;
}
:host .ios-hint {
  max-width: 36rem;
  margin: 0 auto;
  padding: 0.5rem 2.5rem 0.6rem 1rem;
  font-size: 0.85rem;
  position: relative;
  background: rgba(0, 0, 0, 0.15);
}
:host .dismiss {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  width: 2rem;
  height: 2rem;
  background: none;
  border: 0;
  color: #fff;
  cursor: pointer;
}
`,w=t({NavComponent:()=>E}),T=`vline-arrivals:ios-hint-dismissed`,E=class extends d{static tagName=`app-nav`;constructor(){super(S,C)}init(){this.querySelector(`[data-settings]`).innerHTML=b.settings,this.delegate(`click`,`[data-install]`,()=>v()),this.delegate(`click`,`[data-dismiss]`,()=>{try{localStorage.setItem(T,`1`)}catch{}this.#t(g.getState().mode)})}#e=e=>this.#t(e.detail.mode);#t(e){let t=!1;try{t=localStorage.getItem(T)===`1`}catch{}this.querySelector(`[data-install]`).hidden=e!==`prompt`,this.querySelector(`[data-ios-hint]`).hidden=e!==`ios`||t}connected(){g.addEventListener(`change`,this.#e),this.#t(g.getState().mode)}disconnectedCallback(){g.removeEventListener(`change`,this.#e)}};customElements.get(E.tagName)||customElements.define(E.tagName,E),_();var D=u.getInstance();if(D.notFound=`not-found-page`,D.registerRoute({path:`/`,component:`home-page`}),D.registerRoute({path:`/settings`,component:`settings-page`}),D.start(),`serviceWorker`in navigator){let e=!navigator.serviceWorker.controller;navigator.serviceWorker.register(`sw.js`),navigator.serviceWorker.ready.then(({active:t})=>{if(e){let e=performance.getEntriesByType(`resource`);t?.postMessage(e.map(e=>e.name))}})}export{x as n,d as r,b as t};