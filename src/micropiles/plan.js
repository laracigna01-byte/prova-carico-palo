// Visita di collaudo 2, 11/12/2026. Tempi relativi al singolo gradino.
const up = [0, 2, 4, 8, 15];
const down = [0, 5, 10, 15];
function step(cycle, n, d, unload, times) {
  const base = cycle === 3 ? 'Pprova' : 'Pes';
  return {cycle, base, n, d, times, label:
    (unload ? 'Scarico' : 'Carico') + ' · ' + n + '/' + d + ' ' + base};
}
function ramp(cycle, count, lastUnload) {
  return [
    ...Array.from({length: count}, (_, i) =>
      step(cycle, i+1, count, false, i+1 === count ? [...up,30] : up)),
    ...[2,1,0].map(n => step(cycle,n,3,true,n ? down : lastUnload))
  ];
}
export const plan = [
  ...ramp(1,4,[...down,30]),
  ...[1,2,3].flatMap(n => [
    step(2,n,3,false,up),
    step(2,0,3,true,n === 3 ? [0,5,15] : [0,5])
  ]),
  ...ramp(3,9,down)
];
export function number(value) {
  const s = String(value ?? '').trim().replace(',', '.');
  return /^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) && Number.isFinite(+s) ? +s : null;
}
export function target(step, data) {
  const load = number(data[step.base]);
  return step.n === 0 ? 0 : load > 0 ? load * step.n / step.d : null;
}
export function mean(values) {
  const nums = values.map(number);
  return nums.length === 3 && !nums.includes(null) ? nums.reduce((a,b)=>a+b,0)/3 : null;
}

export function chartSeries(data, compare=false) {
  const series = [1,2,3].map(n=>({name:(compare?'Comparatore ':'Ciclo ')+n,points:[]}));
  const zero = [1,2,3].map(c=>number(data['zero'+c]));
  if (zero.includes(null)) return series;
  const origin = {name:'Zero iniziale',x:0,y:0};
  series.forEach((s,i)=>{if(compare || i===0) s.points.push(origin)});
  let previous;
  plan.forEach((step,i)=>{
    const x = target(step,data);
    const points = series[step.cycle-1].points;
    if (!compare && !points.length && previous?.x===0) points.push(previous);
    previous = null;
    if (x===null) return;
    for (const t of [...step.times,...(data['extra'+i]||[])]) {
      const values = zero.map((z,j)=>number(data[[i,t,j+1]]));
      if (values.includes(null)) continue;
      const delta = values.map((v,j)=>zero[j]-v);
      const point = {pressure:pressure(x,data),name:'G'+(i+1)+' · '+step.label+' · '+t+' min',x,y:delta.reduce((a,b)=>a+b,0)/3};
      if (compare) series.forEach((s,j)=>s.points.push({...point,y:delta[j]}));
      else points.push(point);
      previous = point;
    }
  });
  return series;
}

// Compare readings within a single constant-load stage only.
export function variation(data, index, minute, comparator) {
  const end = number(data[[index, minute, comparator]]);
  const start = number(data[[index, minute-15, comparator]]);
  if (minute < 15 || end === null || start === null) return null;
  const delta = Math.abs(end-start);
  const tolerance = Number.EPSILON * Math.max(1,Math.abs(start),Math.abs(end));
  return {delta, within: delta <= 0.025 + tolerance};
}

export function times(data,i) {
  return [...plan[i].times,...(data['extra'+i] || [])];
}
export function readings(data,i,t) {
  return [1,2,3].map(c=>data[[i,t,c]] ?? '');
}

// Linear nominal conversion. Never extrapolate above the rated pair.
export function capacity(data){
  const value=number(data.jackLoad);
  const kn=data.jackUnit==='t'?Number((value*9.81).toFixed(9)):value;
  return value>0 && Number.isFinite(kn) && kn>0 ? kn : null;
}
export function pressure(load,data){
  const limit=capacity(data), bar=number(data.jackBar);
  if(!limit || !(bar>0) || load==null || load<0 || load>limit)return null;
  return Math.round(load/limit*bar*100)/100;
}
export function barLabel(load,data){
  if(load!=null && capacity(data) && load>capacity(data))return 'Fuori portata';
  const value=pressure(load,data);
  return value==null?'— bar':value.toFixed(2).replace('.',',')+' bar';
}
