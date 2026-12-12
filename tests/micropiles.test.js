import test from 'node:test';
import assert from 'node:assert/strict';
import {plan,mean,target,chartSeries,variation} from '../src/micropiles/plan.js';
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
test('Micropali - baseline, tempi e serie',()=>{
 const data={Pes:120,Pprova:180,zero1:10,zero2:10,zero3:10};
 for(const i of [0,7,13]) for(const c of [1,2,3]) data[[i,2,c]]=10-c;
 const curves=chartSeries(data);
 assert.deepEqual(curves.map(s=>s.points.at(-1).x),[30,40,20]);
 assert.equal(curves[0].points[1].y,2);
 assert.equal(chartSeries(data,true)[2].points[1].y,3);
 assert.equal(chartSeries({...data,zero1:''})[0].points.length,0);
});
test('Micropali - variazione assoluta a 15 minuti per singolo comparatore',()=>{
 const d={'0,0,1':'10','0,15,1':'10,025','0,30,1':'9.999','0,0,2':'0','0,15,2':'-0.026'};
 assert.equal(variation(d,0,15,1).within,true);
 assert.equal(variation(d,0,30,1).within,false);
 assert.equal(variation(d,0,15,2).within,false);
 assert.equal(variation(d,0,15,3),null);
 assert.equal(variation(d,1,15,1),null);
 assert.equal(variation(d,0,5,1),null);
});
