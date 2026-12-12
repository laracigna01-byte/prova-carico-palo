import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode,mergeBackup} from '../src/micropiles/backup.js';
const a={id:'a',Commessa:'Roma',extra0:[30],'0,30,1':'0,01',zero1:'0'};
const b={id:'b',Note:'seconda'};
test('Micropali JSON: ripristino totale e importazione ripetuta',()=>{
 const file=encode([a,b]);
 const {records}=mergeBackup([{id:'empty'}],file);
 assert.deepEqual(records,[a,b]);
 assert.equal(mergeBackup(records,file).added,0);
});
test('Micropali JSON: versioni diverse conservate una sola volta',()=>{
 const old={...a,Commessa:'Altro'};
 const result=mergeBackup([old],encode([a]));
 assert.equal(result.copies,1);
 assert.deepEqual(result.records[1],old);
 assert.equal(mergeBackup(result.records,encode([a])).added,0);
});
test('Micropali JSON: scarto integrale dei file non validi',()=>{
 for(const bad of [{extra0:[5]}, {'25,0,1':'1'}, {Note:[]},{extra25:[]}]){
   assert.throws(()=>mergeBackup([a],encode([a,{...b,...bad}])));
 }
 assert.throws(()=>mergeBackup([a],'{}'));
});
