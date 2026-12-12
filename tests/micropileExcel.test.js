import test from 'node:test';
import assert from 'node:assert/strict';
import {workbook} from '../src/micropiles/excel.js';
import {plan,times} from '../src/micropiles/plan.js';

test('Minuta micropali: tre cicli, letture aggiunte e terne parziali',async()=>{
  const data={Pes:'120',Pprova:'180',zero1:2,zero2:2,zero3:2,extra0:[30]};
  const empty=workbook(data,null);
  assert.equal(empty.worksheets[0].getCell('J7').value,null);
  plan.forEach((s,i)=>{
    for(const t of times(data,i)) for(const c of [1,2,3]) data[[i,t,c]]='1,50';
  });
  const book=workbook(data,null);
  assert.equal(book.worksheets.length,4);
  assert.equal(book.worksheets[0].getCell('F7').value,30);
  assert.equal(book.worksheets[0].getCell('J31').value,0.5);
  assert.equal(book.worksheets[1].getCell('M10').value,'Entro');
  assert.equal(book.worksheets[3].getCell('D5').value,20);
  assert.ok((await book.xlsx.writeBuffer()).length>1000);
  delete data['0,30,1'];
  assert.equal(workbook(data,null).worksheets[0].getCell('F7').value,15);
});

import {pressure} from '../src/micropiles/plan.js';
import {encode,mergeBackup} from '../src/micropiles/backup.js';
test('Pressione nominale, dati mancanti e compatibilità JSON',()=>{
  const d={id:'a',jackLoad:'30',jackUnit:'t',jackBar:'700',Pes:'294,3'};
  assert.equal(pressure(120,{}),null);
  assert.equal(pressure(0,d),0);
  assert.equal(pressure(294.3,d),700);
  assert.equal(pressure(300,d),null);
  assert.equal(pressure(120,{...d,jackUnit:'kN',jackLoad:'240'}),350);
  assert.deepEqual(mergeBackup([],encode([d])).records,[d]);
  const b=workbook(d,null);
  assert.equal(b.worksheets[0].getCell('E7').value,175);
  assert.equal(b.worksheets[1].getCell('E5').value,175);
});
