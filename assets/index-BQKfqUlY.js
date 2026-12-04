var e=Object.defineProperty,t=(t,n)=>{let r=Object.setPrototypeOf({},null);for(var i in t)e(r,i,{get:t[i],enumerable:!0});return n&1||e(r,Symbol.toStringTag,{value:`Module`}),n&2?r:Object.preventExtensions(r)};(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))n(e);new MutationObserver(e=>{for(let t of e)if(t.type===`childList`)for(let e of t.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&n(e)}).observe(document,{childList:!0,subtree:!0});function t(e){let t={};return e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t}function n(e){if(e.ep)return;e.ep=!0;let n=t(e);fetch(e.href,n)}})();var n=(e,t,n)=>{let r=t.lastIndexOf(`?`),i=e[r===-1||r<t.lastIndexOf(`/`)?t:t.slice(0,r)];return i?typeof i==`function`?i():Promise.resolve(i):new Promise((e,r)=>{(typeof queueMicrotask==`function`?queueMicrotask:setTimeout)(r.bind(null,Error(`Unknown variable dynamic import: `+t+(t.split(`/`).length===n?``:`. Note that variables only represent file names one level deep.`))))})},r=`modulepreload`,i=function(e){return`/vline-arrivals/`+e},a={},o={},s=function(e){return e.pathname.endsWith(`.css`)},c=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},l=function(e,t,n){let l=Promise.resolve();if(t&&t.length>0){let e,u=document.querySelector(`meta[property=csp-nonce]`),d=u?.nonce||u?.getAttribute(`nonce`);function f(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}function p(e){return import.meta.resolve?new URL(import.meta.resolve(e)):new URL(e,import.meta.url)}l=f(t.map(t=>{t=i(t,n);let l=p(t),u=s(l);return c(a,l.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=u?e.styles:e.all,n=u?o[l.href]:void 0;if(!n&&t.has(l.href))return;let i=document.createElement(`link`);if(i.rel=u?`stylesheet`:r,u||(i.as=`script`),i.crossOrigin=``,i.href=l.href,d&&i.setAttribute(`nonce`,d),n&&delete o[l.href],n?.isConnected?n.replaceWith(i):document.head.appendChild(i),u)return new Promise((e,t)=>{let n=r=>{i.removeEventListener(`load`,n),i.removeEventListener(`error`,n),r.type===`error`?(o[l.href]=i,t(Error(`Unable to preload CSS for ${l}`))):e(r)};i.addEventListener(`load`,n),i.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function u(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return l.then(t=>{for(let e of t||[])e.status===`rejected`&&u(e.reason);return e().catch(u)})},u=class e extends EventTarget{static instance;routes=[];currentPath=``;notFound;constructor(){super(),window.addEventListener(`popstate`,()=>{this.getAppPath()!==this.currentPath&&this.handleRoute()}),document.addEventListener(`click`,e=>this.handleLinkClick(e))}static getInstance(){return e.instance||=new e,e.instance}get baseUrl(){let e=new URL(document.baseURI).pathname;return e.endsWith(`/`)?e:e+`/`}getAppPath(){let{pathname:e,search:t}=window.location,n=this.baseUrl;return(e.startsWith(n)?e.slice(n.length-1):e)+t}registerRoute(e){let t=e.path.startsWith(`/`)?e.path:`/`+e.path,n=[],r=t.replace(/:([^/]+)/g,(e,t)=>(n.push(t),`([^\\/]+)`));this.routes.push({...e,path:t,regex:RegExp(`^${r}$`),paramNames:n})}start(){return this.handleRoute()}navigate(e){return this.go(e.startsWith(`/`)?e:`/`+e,!0)}handleRoute(){return this.go(this.getAppPath(),!1)}async go(e,t){let[n,r=``]=e.split(`?`),i=Object.fromEntries(new URLSearchParams(r)),a=this.findRoute(n),o={path:n,params:a?.params??{},query:i},s=e=>this.baseUrl+e.slice(1),c=await a?.route.beforeEnter?.(o);if(c===!1){!t&&this.currentPath&&window.history.pushState({},``,s(this.currentPath));return}if(typeof c==`string`)return this.navigate(c);let{pathname:l,search:u}=window.location;t&&l+u!==s(e)&&window.history.pushState({},``,s(e)),this.currentPath=e,a?await this.loadComponent(a.route.component,a.params,i):await this.show404(),this.dispatchEvent(new CustomEvent(`navigate`,{detail:o}))}findRoute(e){for(let t of this.routes){let n=e.match(t.regex);if(n){let e={};return t.paramNames.forEach((t,r)=>{e[t]=decodeURIComponent(n[r+1])}),{route:t,params:e}}}return null}async loadComponent(e,t={},n={}){try{await this.render(e,t,n)}catch(t){console.error(`Failed to load component: ${e}`,t),await this.show404()}}async show404(){try{if(this.notFound)return await this.render(this.notFound)}catch(e){console.error(`Failed to load component: ${this.notFound}`,e)}let e=document.querySelector(`#router-outlet`);e&&(e.innerHTML=`<h1>404 - Page Not Found</h1>`)}async render(e,t={},r={}){let i=document.querySelector(`#router-outlet`);if(!i)return;customElements.get(e)||await n(Object.assign({"../../components/home-page/home-page.ts":()=>l(()=>import(`./home-page-BE051dOH.js`),[]),"../../components/nav-page/nav-page.ts":()=>l(()=>Promise.resolve().then(()=>x),void 0),"../../components/not-found-page/not-found-page.ts":()=>l(()=>import(`./not-found-page-Brie3BGe.js`),[])}),`../../components/${e}/${e}.ts`,5);let a=document.createElement(e);Object.assign(a,t),a.params=t,a.query=r,i.replaceChildren(a)}handleLinkClick(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;let t=e.target.closest(`a[href]`);if(!t||t.hasAttribute(`target`)||t.hasAttribute(`download`))return;let n=t.getAttribute(`href`);n.startsWith(`#`)?(e.preventDefault(),window.location.hash=n):n.startsWith(`/`)&&!n.startsWith(`//`)&&(e.preventDefault(),this.navigate(n))}},d=class extends HTMLElement{template;constructor(e,t){super();let n=this.tagName.toLowerCase(),r=t.replace(/:host/g,n);this.template=document.createElement(`template`),this.template.innerHTML=`<style>${r}</style>${e}`}#e=!1;connectedCallback(){this.#e||(this.#e=!0,this.replaceChildren(this.template.content.cloneNode(!0)),this.init()),this.connected()}init(){}connected(){}delegate(e,t,n){this.addEventListener(e,e=>{if(!(e.target instanceof Element))return;let r=e.target.closest(t);r&&this.contains(r)&&n.call(this,e,r)})}},f=class extends EventTarget{state;constructor(e){super(),this.state={...e}}getState(){return{...this.state}}setState(e){this.state={...this.state,...e},this.dispatchEvent(new CustomEvent(`change`,{detail:this.getState()}))}},p=()=>matchMedia(`(display-mode: standalone)`).matches||navigator.standalone===!0,m=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||navigator.platform===`MacIntel`&&navigator.maxTouchPoints>1,h=null,g=new f({mode:p()?`installed`:m()?`ios`:`none`});function _(){addEventListener(`beforeinstallprompt`,e=>{e.preventDefault(),h=e,g.setState({mode:`prompt`})}),addEventListener(`appinstalled`,()=>{h=null,g.setState({mode:`installed`})})}async function v(){if(!h)return!1;await h.prompt();let{outcome:e}=await h.userChoice;return h=null,g.setState({mode:e===`accepted`?`installed`:`none`}),e===`accepted`}var y=`<header class="nav">
  <div class="nav-inner">
    <a href="/" class="brand">
      <img src="favicon.svg" alt="" width="28" height="28" />
      <span>V/Line Arrivals</span>
    </a>
    <button type="button" data-install class="install" hidden>Install app</button>
  </div>
  <p data-ios-hint class="ios-hint" hidden>
    Install on iPhone: tap <strong>Share</strong> <span aria-hidden="true">⎋</span> then
    <strong>Add to Home Screen</strong>.
    <button type="button" data-dismiss class="dismiss" aria-label="Dismiss">✕</button>
  </p>
</header>
`,b=`:host {
  display: block;
  position: sticky;
  top: 0;
  z-index: 50;
}
:host .nav {
  background: #7b2c83;
  color: #fff;
  /* The installed app draws under the iOS status bar (black-translucent). */
  padding-top: env(safe-area-inset-top);
}
:host .nav-inner {
  max-width: 36rem;
  margin: 0 auto;
  height: 3.25rem;
  padding: 0 max(1rem, env(safe-area-inset-right)) 0 max(1rem, env(safe-area-inset-left));
  display: flex;
  align-items: center;
  justify-content: space-between;
}
:host .brand {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: -0.01em;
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
  color: #7b2c83;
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
`,x=t({NavComponent:()=>C}),S=`vline-arrivals:ios-hint-dismissed`,C=class extends d{static tagName=`app-nav`;constructor(){super(y,b)}init(){this.delegate(`click`,`[data-install]`,()=>v()),this.delegate(`click`,`[data-dismiss]`,()=>{try{localStorage.setItem(S,`1`)}catch{}this.#t(g.getState().mode)})}#e=e=>this.#t(e.detail.mode);#t(e){let t=!1;try{t=localStorage.getItem(S)===`1`}catch{}this.querySelector(`[data-install]`).hidden=e!==`prompt`,this.querySelector(`[data-ios-hint]`).hidden=e!==`ios`||t}connected(){g.addEventListener(`change`,this.#e),this.#t(g.getState().mode)}disconnectedCallback(){g.removeEventListener(`change`,this.#e)}};customElements.get(C.tagName)||customElements.define(C.tagName,C),_();var w=u.getInstance();if(w.notFound=`not-found-page`,w.registerRoute({path:`/`,component:`home-page`}),w.start(),`serviceWorker`in navigator){let e=!navigator.serviceWorker.controller;navigator.serviceWorker.register(`sw.js`),navigator.serviceWorker.ready.then(({active:t})=>{if(e){let e=performance.getEntriesByType(`resource`);t?.postMessage(e.map(e=>e.name))}})}export{d as t};