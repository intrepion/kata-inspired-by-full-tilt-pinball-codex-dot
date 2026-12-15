import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupDom } from './dom-fixture.mjs';

test('when score storage is unavailable the table starts with an empty ledger',async t=>{
 const {el,win,doc,put,Button}=setupDom(t);
 put('document',doc);
 put('window',win);
 put('HTMLButtonElement',Button);
 put('matchMedia',()=>({matches:true}));
 put('localStorage',{getItem(){throw Error('Local storage is disabled');}});
 let frame;
 put('requestAnimationFrame',f=>{frame=f;return 1;});
 await import('../../../src/main.ts');
 assert.equal(el('storage-note').textContent,'Local storage unavailable.');
 assert.equal(el('records').children[0].textContent,'Your first shift awaits');
 frame(performance.now()+50);
 assert.equal(el('save').textContent,'READY TO SAIL');
 assert.equal(el('overlay').hidden,true);
});
