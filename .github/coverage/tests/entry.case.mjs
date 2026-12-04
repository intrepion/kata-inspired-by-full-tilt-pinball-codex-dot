import { test } from 'node:test';
import a from 'node:assert/strict';

test('keyboard and pointer flows update the pinball controls, overlay and HUD',async t=>{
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
 let frame, now=performance.now()+1, simulation;
 const {Simulation}=await import('../../../src/physics.ts');
 const advance=Simulation.prototype.advance;
 t.mock.method(Simulation.prototype,'advance',function(dt){simulation=this;return advance.call(this,dt);});
 put('document',doc);put('window',win);put('HTMLButtonElement',Button);
 put('matchMedia',q=>{a.equal(q,'(prefers-reduced-motion: reduce)');return {matches:true};});
 put('requestAnimationFrame',f=>{frame=f;return 1;});
 put('localStorage',{getItem:k=>{a.equal(k,'midnight-harbour-scores');return '[300,1000]';}});
 put('AudioContext',class{constructor(){throw Error('unavailable');}});
 const tick=()=>{now+=100;frame(now);}; const text=k=>el(k).textContent;
 const key=(type,k,code,target=el('table'),repeat=false)=>{let prevented=false;win.emit(type,{key:k,code,target,repeat,preventDefault(){prevented=true;}});return prevented;};
 await import('../../../src/main.ts');
 tick();a.equal(text('save'),'READY TO SAIL');a.equal(el('records').children[0].textContent,'1,000');a.equal(draws,1);
 el('launch').emit('pointerdown',{pointerId:7,preventDefault(){}});
 tick();a.notEqual(el('charge').style.width,'0%');
 el('launch').emit('lostpointercapture');
 tick();a.equal(el('charge').style.width,'0%');a.equal(text('save'),'READY TO SAIL');
 el('launch').emit('pointerup');tick();a.equal(text('save'),'READY TO SAIL');
 for(const side of ['left','right']){
  el(side).emit('pointerdown',{pointerId:8,preventDefault(){}});
  a.ok(el(side).states.has('active'));
  el(side).emit('lostpointercapture');
  a.ok(!el(side).states.has('active'));
 }
 a.equal(key('keydown',' ','Space',el('pause')),false);
 tick();a.equal(el('charge').style.width,'0%');
 a.equal(key('keydown',' ','Space'),true);tick();a.match(text('message'),/Launcher charging/);a.notEqual(el('charge').style.width,'0%');
 key('keyup',' ','Space');tick();a.match(text('save'),/BALL SAVE/);
 key('keydown','a','KeyA');a.ok(el('left').states.has('active'));
 win.emit('blur');tick();a.ok(!el('left').states.has('active'));a.equal(text('overlay-label'),'SHIFT ON HOLD');
 el('overlay-action').onclick();tick();a.equal(el('overlay').hidden,true);
 el('right').emit('pointerdown',{pointerId:9,preventDefault(){}});a.equal(el('right').captured,9);a.ok(el('right').states.has('active'));
 el('right').emit('pointercancel');a.ok(!el('right').states.has('active'));
 doc.emit('visibilitychange');tick();a.equal(el('overlay').hidden,true);
 doc.hidden=true;doc.emit('visibilitychange');tick();a.equal(el('overlay').hidden,false);
 el('restart').onclick();tick();a.equal(text('save'),'READY TO SAIL');a.equal(el('overlay').hidden,true);
 el('mute').onclick();a.equal(text('mute'),'Sound unavailable');
 let writes=0;
 const scoreKey='midnight-harbour-scores';
 put('localStorage',{setItem(k,v){a.equal(k,scoreKey);writes++;a.deepEqual(JSON.parse(v),[2300,1000]);throw new Error('Storage quota exceeded');}});
 simulation.rules.phase='over';
 simulation.rules.score=2300;
 simulation.rules.rescues=1;
 tick();a.equal(el('overlay').hidden,false);
 a.equal(text('overlay-label'),'SHIFT COMPLETE');a.equal(text('overlay-action'),'Play again');
 a.match(text('overlay-copy'),/2,300 points/);a.match(text('storage-note'),/storage unavailable/);
 a.equal(el('records').children[0].textContent,'2,300');
 tick();a.equal(writes,1);
 win.emit('blur');a.equal(simulation.rules.paused,false);
 el('overlay-action').onclick();tick();
 a.equal(text('save'),'READY TO SAIL');a.equal(el('overlay').hidden,true);
});
