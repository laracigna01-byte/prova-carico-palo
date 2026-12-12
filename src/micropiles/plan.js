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
