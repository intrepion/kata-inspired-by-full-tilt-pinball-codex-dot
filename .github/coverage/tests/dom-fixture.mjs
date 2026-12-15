import a from 'node:assert/strict';

export function setupDom(t){
 const gradient={addColorStop(){}};
 let draws=0;
 const c={createLinearGradient:()=>gradient,createRadialGradient:()=>gradient};
 for(const op of ['arc','beginPath','clearRect','closePath','fill','fillRect','fillText','lineTo','moveTo','restore','rotate','save','stroke','strokeRect','translate'])
  c[op]=()=>{if(op==='clearRect')draws++;};
 class El {
  listeners=new Map(); textContent=''; hidden=false; attrs=new Map(); style={}; states=new Set();
  classList={remove:(k)=>this.states.delete(k),toggle:(k,on)=>on?this.states.add(k):this.states.delete(k)};
  constructor(id){this.id=id;}
  addEventListener(k,f){this.listeners.set(k,f);}
  emit(k,v={}){this.listeners.get(k)?.(v);}
  replaceChildren(...v){this.children=v;}
  setAttribute(k,v){this.attrs.set(k,v);}
  getContext(k){a.equal(k,'2d');return c;}
  setPointerCapture(id){this.captured=id;}
 }
 class Button extends El{}
 const buttons=['left','right','launch','pause','restart','nudge','overlay-action','mute'];
 const ids='table storage-note records score ball multi objective lock-objective bonus message mission-help stage1 stage2 stage3 save charge overlay overlay-label overlay-title overlay-copy'.split(' ');
 const els=new Map([...buttons.map(k=>[k,new Button(k)]),...ids.map(k=>[k,new El(k)])]);
 const el=k=>{a.ok(els.has(k),k);return els.get(k);};
 const win=new El('win'),doc=new El('doc');doc.hidden=false;doc.getElementById=el;doc.createElement=k=>new El(k);
 const put=(k,v)=>{const old=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});t.after(()=>old?Object.defineProperty(globalThis,k,old):delete globalThis[k]);};
 return {el,win,doc,put,Button,draws:()=>draws};
}
