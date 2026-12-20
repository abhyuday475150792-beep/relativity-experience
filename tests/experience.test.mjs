import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// Lightweight DOM fixture for behaviour tests. Browser layout/visual QA is separate.
class Element {
  constructor(id=''){this.id=id;this.value='';this.min=0;this.max=1;this.hidden=false;this.children=[];this.dataset={};this.listeners={};this.attributes={};this.textContent='';this.style={setProperty(){}};this.classList={toggle(){},add(){},remove(){}};}
  setAttribute(k,v){this.attributes[k]=v;} removeAttribute(k){delete this.attributes[k];}
  addEventListener(k,fn){this.listeners[k]=fn;} click(){this.listeners.click?.({target:this});}
  replaceChildren(...children){this.children=children;} append(e){this.children.push(e);}
  insertBefore(){} scrollIntoView(){} close(){this.open=false;}showModal(){this.open=true;}
  getBoundingClientRect(){return {width:780,height:358,left:0,top:0,right:780,bottom:358};}
}
test('all five chapters, velocity controls, boundary choices, and replay work together',async()=>{
  const html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
  const ids=[...html.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'unique element IDs');
  const elements=new Map(ids.map(id=>[id,new Element(id)]));
  const chapters=Array.from({length:5},(_,i)=>{const e=new Element();e.dataset.part=String(i);return e;});
  const altitudePresets=[400,20200,35786].map(a=>{const e=new Element();e.dataset.altitude=a;return e;});
  globalThis.document={hidden:false,body:new Element('body'),getElementById(id){assert.ok(elements.has(id),`element ${id} exists`);return elements.get(id);},createElement(){return new Element();},querySelector(){return new Element();},querySelectorAll(selector){return selector==='.chapter'?chapters:selector==='[data-altitude]'?altitudePresets:selector==='#presets button'?elements.get('presets').children:[];},addEventListener(){}};
  globalThis.matchMedia=()=>({matches:false});globalThis.ResizeObserver=class{observe(){}};globalThis.requestAnimationFrame=()=>{};globalThis.devicePixelRatio=1;
  const gradient={addColorStop(){}};elements.get('scene').getContext=()=>new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
  await import('../dist/app.mjs');
  const el=id=>elements.get(id),clickPreset=label=>{const e=el('presets').children.find(b=>b.textContent===label);assert.ok(e);e.click();};
  assert.equal(el('speed-main').textContent,'50');assert.ok(el('gamma-metric').textContent.startsWith('1.1547'));
  clickPreset('Walking');assert.ok(el('gamma-metric').textContent.startsWith('1 + '));assert.notEqual(el('speed-main').textContent,'0');
  chapters[1].click();assert.equal(el('orbit-controls').hidden,false);assert.match(el('orbit-status').textContent,/Circular period/);
  altitudePresets[1].click();assert.equal(el('altitude-readout').textContent,'20,200 km');
  clickPreset('90% c');assert.match(el('orbit-status').textContent,/not a freely orbiting/);
  clickPreset('Orbital');assert.match(el('orbit-status').textContent,/Circular period/);
  chapters[2].click();assert.equal(el('speed-main').textContent,'880');
  chapters[3].click();assert.equal(el('speed-main').textContent,'50');
  chapters[4].click();clickPreset('99.99% c');assert.equal(el('limit-warning').hidden,false);
  el('velocity').value=299792458;el('velocity').listeners.input();assert.ok(Number(el('velocity').value)<299792458);assert.equal(el('permission-dialog').open,true);
  el('keep-mass').click();assert.equal(el('permission-dialog').open,false);assert.equal(el('mass-metric').textContent,'1,000 kg');
  el('permission-open').click();el('go-massless').click();assert.equal(el('velocity').value,299792458);assert.equal(el('velocity').disabled,true);assert.equal(el('mass-metric').textContent,'0 kg');assert.equal(el('time-difference').textContent,'ZERO');assert.match(el('gamma-metric').textContent,/Undefined/);assert.equal(el('final-result').hidden,false);
  el('replay').click();assert.equal(document.body.dataset.part,0);assert.equal(el('speed-main').textContent,'50');assert.equal(el('reference-time').textContent,'00:00:00.000');
});
