import { test } from 'node:test';
import a from 'node:assert/strict';
import { render } from '../../../src/render.ts';
import { Simulation, dock } from '../../../src/physics.ts';

function trace(sim, reduced=false) {
 const labels=[], arcs=[], gradient=[], clear=[];
 let depth=0;
 const c={};
 for(const op of ['beginPath','closePath','fill','fillRect','lineTo','moveTo','rotate','stroke','strokeRect','translate'])
   c[op]=(...xs)=>a.ok(xs.every(Number.isFinite),op);
 const g={addColorStop:(offset,color)=>{a.ok(offset>=0 && offset<=1);a.equal(typeof color,'string');}};
 c.createLinearGradient=()=>g;
 c.createRadialGradient=(...v)=>{gradient.push(v);return g;};
 c.arc=(...v)=>{a.ok(v.every(Number.isFinite));a.ok(v[2]>=0);arcs.push(v);};
 c.clearRect=(...v)=>clear.push(v);
 c.save=()=>depth++;
 c.restore=()=>{a.ok(depth>0);depth--;};
 c.fillText=(s,x,y)=>{a.equal(typeof s,'string');a.ok(Number.isFinite(x) && Number.isFinite(y));labels.push(s);};
 render(c,sim,reduced);a.equal(depth,0);a.deepEqual(clear,[[0,0,520,860]]);
 return {labels,arcs,gradient};
}
test('the canvas announces lock progression and renders each multiball separately',()=>{
 const sim=new Simulation();
 const shoot=()=>{sim.ball={x:dock.x,y:dock.y+35,vx:0,vy:-300};sim.advance(.08);};
 a.ok(trace(sim).labels.includes('0/3 BUOYS'));
 sim.launch(1);
 for(let id=0;id<3;id++)sim.rules.hit('buoy',id);
 a.ok(trace(sim).labels.includes('LOCK LIT'));
 shoot(); a.ok(trace(sim).labels.includes('1 LOCKED'));
 sim.launch(1);shoot();
 for(let i=0;i<5;i++)sim.rules.hit('bumper',i);
 sim.pulses.set('bumper0',sim.rules.time - .1);
 const r=trace(sim);
 a.ok(r.arcs.some(v=>v[0]===190&&v[1]===270&&v[2]>38),'active bumper pulse expands its ring');
 a.ok(!trace(sim,true).arcs.some(v=>v[0]===190&&v[1]===270&&v[2]>38));
 a.ok(r.labels.includes('MULTIBALL'));a.ok(r.labels.includes('JACKPOT 10,000'));
 a.equal(r.gradient.length,2);
 for(const ball of sim.balls) a.ok(r.arcs.some(v=>v[0]===ball.x&&v[1]===ball.y&&v[2]===9));
 sim.rules.hit('beacon',0);a.ok(trace(sim).labels.includes('BEACON'));
});
test('reduced motion suppresses active ball trails without hiding the ball or tilt label',()=>{
 const sim=new Simulation();sim.launch(.75);
 for(let i=0;i<20;i++)sim.advance(1/120);
 a.ok(sim.trailFor(sim.ball).length>0);
 const regular=trace(sim), quiet=trace(sim,true);
 a.ok(regular.arcs.length>quiet.arcs.length);
 a.deepEqual(regular.gradient,quiet.gradient);
 sim.rules.tilted=true;
 a.ok(trace(sim,true).labels.includes('T I L T'));
});
