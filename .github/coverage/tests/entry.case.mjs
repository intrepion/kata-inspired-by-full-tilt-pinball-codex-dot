import { test } from 'node:test';
import a from 'node:assert/strict';
import {setupDom} from './dom-fixture.mjs';

test('keyboard and pointer flows update the pinball controls, overlay and HUD',async t=>{
 const {el,win,doc,put,Button,draws}=setupDom(t);
 let frame, now=performance.now()+1, simulation;
 const {Simulation,dock}=await import('../../../src/physics.ts');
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
 tick();a.equal(text('save'),'READY TO SAIL');a.equal(el('records').children[0].textContent,'1,000');a.equal(draws(),1);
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
 const notes=[];
 put('AudioContext',class{
  currentTime=1;destination={};resume(){}
  createOscillator(){return {frequency:{setValueAtTime:f=>notes.push(f),exponentialRampToValueAtTime(){}},connect:g=>g,start(){},stop(){}};}
  createGain(){return {gain:{setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}};}
 });
 el('mute').onclick();a.equal(el('mute').attrs.get('aria-label'),'Mute sound');
 a.deepEqual(notes,[440]);
 a.equal(key('keydown','p','KeyP',el('table'),true),true);tick();a.equal(el('overlay').hidden,true);
 key('keydown','p','KeyP');tick();a.equal(el('overlay').hidden,false);
 el('launch').emit('pointerdown',{pointerId:10,preventDefault(){}});
 el('launch').emit('pointerup');tick();a.equal(text('save'),'READY TO SAIL');
 el('overlay-action').onclick();tick();
 key('keydown',' ','Space');key('keyup',' ','Space');tick();
 a.ok(notes.includes(180));
 key('keyup','ArrowUp','ArrowUp');
 for(const [kind,freq] of [['bumper',330],['beacon',880],['buoy',550]]){
  simulation.onHit(kind);a.equal(notes.at(-1),freq);
 }
 el('mute').onclick();a.equal(text('mute'),'Sound off');
 simulation.rules.tick(6);
 key('keydown','n','KeyN');tick();a.match(text('save'),/NUDGE 1\/3/);
 simulation.rules.tick(.5);el('nudge').onclick();tick();a.match(text('save'),/NUDGE 2\/3/);
 simulation.rules.tick(.5);key('keydown','ArrowUp','ArrowUp');tick();a.equal(text('save'),'TILT');
 key('keydown','r','KeyR');tick();a.equal(text('save'),'READY TO SAIL');

 simulation.launch(1);
 for(let i=0;i<3;i++)simulation.rules.hit('buoy',i);
 tick();a.match(text('mission-help'),/five times/);
 for(let i=0;i<5;i++)simulation.rules.hit('bumper',i);
 tick();a.match(text('mission-help'),/central lighthouse/);
 const dockShot=()=>{simulation.ball={x:dock.x,y:dock.y+35,vx:0,vy:-300};simulation.advance(.08);};
 dockShot();tick();a.match(text('lock-objective'),/DOCK LOCKED/);
 simulation.launch(1);dockShot();tick();
 a.match(text('ball'),/2 LIVE/);a.match(text('lock-objective'),/LIGHTHOUSE JACKPOT/);
 simulation.rules.hit('beacon',0);tick();
 a.match(text('lock-objective'),/1 JACKPOT/);a.match(text('stage3'),/Rescue · 1/);
 put('localStorage',{setItem(k,v){a.equal(k,scoreKey);a.ok(JSON.parse(v)[0]>2300);}});
 simulation.rules.phase='over';tick();
 el('pause').onclick();
 a.equal(simulation.rules.paused,false);
});
