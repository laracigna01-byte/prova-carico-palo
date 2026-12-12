import {plan,times} from './plan.js';

const format='DISMAT-Micropali-20261211';
const fields=new Set(['jackLoad','jackBar','jackUnit','Commessa','Micropalo','Data','Pes','Pprova','Note','zero1','zero2','zero3']);
const validId=id=>typeof id==='string' && /^[a-z0-9-]{1,80}$/i.test(id);
export function encode(records){
  return JSON.stringify({format,version:1,records});
}
function valid(r){
  if(!validId(r?.id) || (r.origin!==undefined&&!validId(r.origin)))return false;
  if(r.jackUnit!==undefined && !['t','kN'].includes(r.jackUnit))return false;
  const allowed=new Set(fields);
  for(const [i,s] of plan.entries()){
    const k='extra'+i;
    if(Object.hasOwn(r,k)){
      const list=r[k];
      if(!Array.isArray(list)||!list.every((v,j)=>Number.isFinite(v)&&v>(j?list[j-1]:s.times.at(-1))))return false;
    }
    for(const t of times(r,i))for(const c of [1,2,3])allowed.add([i,t,c].join(','));
  }
  return Object.entries(r).every(([k,v])=>k==='id'||k==='origin'||
    (allowed.has(k)&&typeof v==='string')||(/^extra([0-9]|1\d|2[0-4])$/.test(k)&&Array.isArray(v)));
}
function signature(r){
  return JSON.stringify([r.origin||r.id,Object.keys(r).sort().filter(k=>k!=='id'&&k!=='origin').map(k=>[k,r[k]])]);
}
export function mergeBackup(local,text){
  const file=JSON.parse(text.replace(/^\uFEFF/,''));
  if(file?.format!==format||file.version!==1||!Array.isArray(file.records)||!file.records.length||!file.records.every(valid))
    throw Error('Backup non compatibile');
  const seen=new Set(local.map(signature));
  const ids=new Set(local.map(r=>r.id));
  const added=[];
  let copies=0;
  for(const r of file.records){
    const sig=signature(r);
    if(seen.has(sig))continue;
    seen.add(sig);
    if(ids.has(r.id)){
      r.origin=r.origin||r.id;
      r.id=crypto.randomUUID();
      copies++;
    }
    ids.add(r.id);
    added.push(r);
  }
  const empty=local.length===1&&Object.keys(local[0]).length===1;
  return {records:added.concat(empty&&added.length?[]:local),added:added.length,copies,skipped:file.records.length-added.length};
}
export function downloadBackup(records,name){
  const url=URL.createObjectURL(new Blob([encode(records)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='DISMAT-Micropali-'+name.replace(/[^a-z0-9_-]+/gi,'_')+'-'+new Date().toISOString().slice(0,19).replace(/:/g,'-')+'.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
}
