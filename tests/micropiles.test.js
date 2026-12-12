import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,mean,target} from '../src/micropiles/plan.js';
test('Micropali - tempi e carichi per ciclo',()=>{
  const cycles=[1,2,3].map(c=>plan.filter(s=>s.cycle===c));
  assert.deepEqual(cycles.map(rows=>rows.reduce((n,s)=>n+s.times.at(-1),0)),[135,70,195]);
  assert.deepEqual(cycles.map(rows=>rows.map(s=>target(s,{Pes:120,Pprova:180}))),[
    [30,60,90,120,80,40,0],[40,0,80,0,120,0],[20,40,60,80,100,120,140,160,180,120,60,0]
  ]);
  assert.equal(target(plan[0],{}),null);
  assert.equal(mean(['0','-1,5','3']),0.5);
  assert.equal(mean(['','1','2']),null);
});
