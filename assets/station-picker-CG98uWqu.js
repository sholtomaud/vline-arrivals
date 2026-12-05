import{r as e}from"./index-DB3ZzWlH.js";import{l as t,s as n}from"./eta-service-ayBavKLA.js";var r=`<div class="picker">
  <label class="picker-label" data-label></label>
  <input
    class="picker-input"
    data-input
    type="text"
    role="combobox"
    aria-autocomplete="list"
    aria-expanded="false"
    autocomplete="off"
    autocapitalize="words"
    spellcheck="false"
    enterkeyhint="done"
  />
  <div class="picker-pop" data-pop hidden>
    <div role="listbox" data-list></div>
    <p class="picker-empty" data-empty hidden>No station by that name</p>
  </div>
</div>
`,i=`:host {
  display: block;
  position: relative;
  min-width: 0;
}
:host .picker-label {
  display: block;
  font-size: 0.8rem;
  color: var(--ink-soft);
  margin-bottom: 0.15rem;
}
:host .picker-input {
  width: 100%;
  font: 600 1.35rem/1.2 var(--font-board);
  letter-spacing: 0.01em;
  color: var(--ink);
  background: var(--sheet);
  border: 1.5px solid var(--rule);
  border-radius: var(--radius);
  padding: 0.55rem 0.7rem;
  min-height: 3rem;
}
:host .picker-input:focus {
  border-color: var(--line);
  outline: 3px solid var(--focus);
  outline-offset: 1px;
}
:host .picker-pop {
  position: absolute;
  z-index: 30;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  max-height: min(55vh, 22rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  background: var(--sheet);
  border: 1.5px solid var(--line);
  border-radius: var(--radius);
  box-shadow: 0 12px 28px rgba(31, 26, 43, 0.22);
}
:host .picker-group-label {
  position: sticky;
  top: 0;
  margin: 0;
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--ink-soft);
  background: var(--paper);
  border-bottom: 1px solid var(--rule);
}
:host [role='option'] {
  padding: 0.65rem 0.75rem;
  min-height: 2.75rem;
  font: 500 1.15rem/1.2 var(--font-board);
  color: var(--ink);
  cursor: pointer;
  border-bottom: 1px solid var(--rule);
}
:host [role='option'][aria-selected='true'] {
  background: var(--line);
  color: var(--on-line);
}
:host [role='option'] mark {
  background: none;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
}
:host .picker-empty {
  margin: 0;
  padding: 0.75rem;
  color: var(--ink-soft);
}
@media (max-width: 380px) {
  :host .picker-input {
    font-size: 1.15rem;
    padding: 0.55rem 0.5rem;
  }
}
:host .picker-input {
  text-overflow: ellipsis;
}
`,a=0,o=class extends e{static tagName=`station-picker`;#e=[];#t=``;#n=[];#r=-1;#i=`station-picker-${++a}`;constructor(){super(r,i)}get#a(){return this.querySelector(`[data-input]`)}set options(e){let t=e.length===this.#e.length&&e.every((e,t)=>e.name===this.#e[t]?.name);this.#e=e;let n=this.querySelector(`[data-pop]`);!t&&n&&!n.hidden&&this.#o(this.#a.value===this.#t?``:this.#a.value)}get value(){return this.#t}set value(e){this.#t=e,this.#a&&(this.#a.value=e)}init(){let e=this.#a,t=this.querySelector(`[data-label]`),n=this.querySelector(`[data-list]`);e.id=`${this.#i}-input`,e.name=this.dataset.name??``,e.value=this.#t,t.htmlFor=e.id,t.textContent=this.dataset.label??``,n.id=`${this.#i}-list`,n.setAttribute(`aria-label`,`${this.dataset.label??``} stations`),e.setAttribute(`aria-controls`,n.id),e.addEventListener(`focus`,()=>{e.select(),this.#o(``)}),e.addEventListener(`input`,()=>this.#o(e.value)),e.addEventListener(`keydown`,e=>this.#u(e)),e.addEventListener(`blur`,()=>{window.setTimeout(()=>this.#f(),0)}),n.addEventListener(`pointerdown`,e=>{let t=e.target.closest(`[role="option"]`);t&&(e.preventDefault(),this.#d(this.#n[Number(t.dataset.index)]))})}#o(e){this.#n=n(this.#e,e).slice(0,80),this.#r=e.trim()&&this.#n.length?0:-1,this.#c(e),this.querySelector(`[data-pop]`).hidden=!1,this.#a.setAttribute(`aria-expanded`,`true`)}#s(){this.querySelector(`[data-pop]`).hidden=!0,this.#a.setAttribute(`aria-expanded`,`false`),this.#a.removeAttribute(`aria-activedescendant`)}#c(e){let t=this.querySelector(`[data-list]`),n=e.trim().toLowerCase(),r=new Map;this.#n.forEach((e,t)=>{r.has(e.group)||r.set(e.group,[]),r.get(e.group).push(t)});let i=[],a=0;for(let[e,t]of r){let r=document.createElement(`div`);r.setAttribute(`role`,`group`);let o=document.createElement(`p`);o.className=`picker-group-label`,o.id=`${this.#i}-g${a++}`,o.textContent=e,r.setAttribute(`aria-labelledby`,o.id),r.append(o);for(let e of t){let t=this.#n[e],i=document.createElement(`div`);i.setAttribute(`role`,`option`),i.id=`${this.#i}-o${e}`,i.dataset.index=String(e),i.setAttribute(`aria-selected`,String(e===this.#r));let a=n?t.name.toLowerCase().indexOf(n):-1;if(a>=0){let e=document.createElement(`mark`);e.textContent=t.name.slice(a,a+n.length),i.append(t.name.slice(0,a),e,t.name.slice(a+n.length))}else i.textContent=t.name;r.append(i)}i.push(r)}t.replaceChildren(...i),this.querySelector(`[data-empty]`).hidden=this.#n.length>0,this.#l()}#l(){let e=this.#a;if(this.querySelectorAll(`[role="option"]`).forEach(e=>e.setAttribute(`aria-selected`,String(Number(e.dataset.index)===this.#r))),this.#r<0){e.removeAttribute(`aria-activedescendant`);return}let t=`${this.#i}-o${this.#r}`;e.setAttribute(`aria-activedescendant`,t),document.getElementById(t)?.scrollIntoView({block:`nearest`})}#u(e){let t=!this.querySelector(`[data-pop]`).hidden;if(e.key===`ArrowDown`||e.key===`ArrowUp`){e.preventDefault(),t||this.#o(this.#a.value);let n=this.#n.length;if(!n)return;this.#r=e.key===`ArrowDown`?(this.#r+1)%n:(this.#r-1+n)%n,this.#l()}else e.key===`Enter`?t&&this.#r>=0&&(e.preventDefault(),this.#d(this.#n[this.#r])):e.key===`Escape`&&t&&(e.preventDefault(),this.#a.value=this.#t,this.#s())}#d(e){if(!e)return;this.#s();let n=t(e.name)!==t(this.#t);this.value=e.name,n&&this.dispatchEvent(new Event(`change`,{bubbles:!0}))}#f(){if(this.contains(document.activeElement))return;this.#s();let e=this.#a.value.trim(),n=this.#e.find(n=>t(n.name)===t(e));n?this.#d(n):this.#a.value=this.#t}};customElements.get(o.tagName)||customElements.define(o.tagName,o);export{o as StationPicker};