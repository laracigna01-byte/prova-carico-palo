import {mergeBackup,downloadBackup} from './backup';
import {useRef,useState} from 'react';
import {Header} from '../components/Header';
import {LoadDisplacementChart} from "../components/Results";
import {capacity,barLabel,times,readings,variation,chartSeries,plan,mean,number,target} from './plan';
import './micro.css';

const key = 'dismat.micropiles.20261211.v1';
const fields = ['Commessa','Micropalo','Data','Pes','Pprova','Note'];
const format = value => value == null ? '—' : value.toFixed(3).replace('.',',');
const blank = () => ({id:crypto.randomUUID(),jackLoad:'30',jackUnit:'t',jackBar:'700'});
function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved === null) return {records:[blank()]};
    if (saved?.length && saved.every(item=>item.id)) return {records:saved};
  } catch { /* Preserve unreadable drafts. */ }
  return {records:[blank()], blocked:true};
}
export function Micropiles({theme,setTheme,close}) {
  const [store,setStore] = useState(load);
  const picker=useRef(null);
  const [message,notify]=useState('');
  async function restore(event){
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file)return;
    const before=localStorage.getItem(key);
    let result;
    try {
      result=mergeBackup(before===null ? [] : store.records,await file.text());
    } catch {
      return notify('File non valido. Seleziona un JSON esportato da Micropali. Archivio invariato.');
    }
    if(!result.added)return notify('Prove già presenti. Nessun duplicato aggiunto.');
    try {
      if(localStorage.getItem(key)!==before || (before && JSON.stringify(store.records)!==before))
        return notify('Archivio modificato. Riapri Micropali prima di importare.');
      localStorage.setItem(key,JSON.stringify(result.records));
    } catch {
      return notify('Salvataggio non riuscito. Controlla lo spazio disponibile. Archivio invariato.');
    }
    setStore({records:result.records});select(0);go(0);
    notify('Prove importate: '+result.added+' · di cui copie per modifiche: '+result.copies+' · già presenti: '+result.skipped);
  }
  const [selected,select] = useState(0);
  const [index,go] = useState(0);
  const data = store.records[selected];
  const [compare,setCompare] = useState(false);
  const series = chartSeries(data,compare);
  const current = plan[index];
  const [busy,setBusy] = useState(false);
  const progress=plan.map((_,i)=>times(data,i).filter(t=>mean(readings(data,i,t))!==null).length);
  async function exportExcel(){
    setBusy(true);
    try {
      const {download}=await import('./excel.js');
      await download(data);
    } catch {
      window.alert("Esportazione Excel non riuscita. Le letture restano nella scheda.");
    } finally {setBusy(false)}
  }
  function save(records) {
    try {
      if (store.blocked) throw Error();
      localStorage.setItem(key,JSON.stringify(records));
      setStore({records});
    } catch { setStore({...store,records,error:true}); }
  }
  function edit(field,value) {
    save(store.records.map(r=>r.id===data.id ? {...r,[field]:value} : r));
  }
  function addTime() {
    const last = times(data,index).at(-1);
    const t = number(window.prompt('Minuti dal principio del gradino, oltre '+last,last+15));
    if (t===null) return;
    if (t<=last) return window.alert('Inserire un tempo crescente.');
    edit('extra'+index,[...(data['extra'+index]||[]),t]);
  }
  return <main className="app-shell micro">
    <Header micro onSwitch={close} {...{theme,setTheme}}/>
    <nav className="palo-quick-nav">
      <button onClick={()=>{save([blank(),...store.records]);select(0);go(0)}}>+ Nuova prova</button>
      <button className="xlsx" disabled={busy} onClick={exportExcel}>{busy?'Preparazione…':'Minuta Excel'}</button>
      <button onClick={()=>window.print()}>Stampa / PDF · tutti i cicli</button>
    </nav>
    <div className="screen">
      {store.error || store.blocked ? <p role="alert" className="warning-box">Salvataggio non disponibile. Stampa prima di uscire.</p> :
        <p>Archivio Micropali · salvataggio automatico solo su questo browser</p>}
      <div className="row-actions micro-backup">
        <input hidden ref={picker} type="file" accept=".json,application/json" onChange={restore}/>
        <button disabled={store.blocked||store.error} onClick={()=>picker.current.click()}>Importa JSON</button>
        <button onClick={()=>downloadBackup([data],[data.Commessa,data.Micropalo,data.id.slice(0,6)].filter(Boolean).join('-'))}>Esporta prova JSON</button>
        <button onClick={()=>downloadBackup(store.records,'Archivio')}>Esporta archivio JSON</button>
      </div>
      {message && <p role="status">{message}</p>}
      <select aria-label="Archivio micropali" value={selected} onChange={e=>{select(+e.target.value);go(0)}}>
        {store.records.map((r,i)=><option key={r.id} value={i}>{r.origin?"Copia · ":""}{[r.Commessa,r.Micropalo,r.Data,r.id.slice(0,6)].filter(Boolean).join(' · ')}</option>)}
      </select>
      <details className="micro-setup" open>
      <summary>Dati prova e zero iniziale</summary>
      <div className="micro-fields">
        {fields.map(f=><label key={f}>{f}{f.startsWith('P')?' (kN)':''}
          <input type={f==='Data'?'date':'text'} inputMode={f.startsWith('P')?'decimal':undefined}
            value={data[f]??''} aria-invalid={f.startsWith('P') && !(number(data[f])>0)}
            onChange={e=>edit(f,e.target.value)}/></label>)}
      </div>
      <h3>Martinetto · pressione nominale</h3>
      <div className="micro-fields">
        <label>Portata nominale<input inputMode="decimal" value={data.jackLoad??''} onChange={e=>edit('jackLoad',e.target.value)}/></label>
        <label>Unità portata<select style={{margin:0,marginTop:5}} value={data.jackUnit||'kN'} onChange={e=>save(store.records.map(r=>r.id===data.id?{...r,jackUnit:e.target.value,jackLoad:''}:r))}><option>kN</option><option>t</option></select></label>
        <label>Pressione alla portata (bar)<input inputMode="decimal" value={data.jackBar??''} onChange={e=>edit('jackBar',e.target.value)}/></label>
      </div>
      <p>Verifica portata e pressione del martinetto prima della prova. I valori iniziali di 30 t e 700 bar sono modificabili. Stima lineare da verificare con la taratura. I bar indicati non sono letture del manometro.</p>
      <b>Pes · {barLabel(number(data.Pes),data)} ·  Pprova · {barLabel(number(data.Pprova),data)}</b>
      <h3>Zero iniziale a carico nullo · mm</h3>
      <div className="micro-fields">{[1,2,3].map(c=><label key={c}>Comparatore {c}
        <input inputMode="decimal" value={data['zero'+c]??''} onChange={e=>edit('zero'+c,e.target.value)}/>
      </label>)}</div>
      </details>
      <div className="micro-stats">
        <div>Gradino <b>{index+1} / {plan.length}</b></div>
        <div>Carico previsto <b>{format(target(current,data))} kN</b></div>
        <div>Pressione teorica <b>{barLabel(target(current,data),data)}</b></div>
        <div>Terne inserite <b>{progress.reduce((a,b)=>a+b,0)} / {plan.reduce((a,_,i)=>a+times(data,i).length,0)}</b></div>
      </div>
      {(!capacity(data)||!(number(data.jackBar)>0)) && <p>Per visualizzare i bar completa i dati del martinetto.</p>}
      <details><summary>Programma · 6 h 40 min</summary><p>Durata indicativa · 6 h 40 min, salvo prolungamenti. Ciclo 1 · scarico finale a 30′. Ciclo 2 · scarico completo a zero dopo ogni carico. Ciclo 3 · ultimo gradino di carico di 30 min, per un totale di 3 h 15 min.</p></details>
      <div className="palo-cycle-tabs">
        {[1,2,3].map(c=><button key={c} className={current.cycle===c?'is-active':''} onClick={()=>go(plan.findIndex(s=>s.cycle===c))}>
          <strong>Ciclo {c}</strong><small>{[135,70,195][c-1]} min</small></button>)}
      </div>
      <select aria-label="Gradino" value={index} onChange={e=>go(+e.target.value)}>
        {plan.map((s,i)=><option key={i} value={i}>{i+1} · {s.label} · {format(target(s,data))} kN · {barLabel(target(s,data),data)} · {progress[i]}/{times(data,i).length}</option>)}
      </select>
    </div>
    <div className="paper">Martinetto · {data.jackLoad||"—"} {data.jackUnit||"kN"} a {data.jackBar||"—"} bar · Zero iniziale (mm) · {[1,2,3].map(c=>data["zero"+c]||"—").join(" / ")}</div>
    {plan.map((s,i)=><section key={i} className={i===index?'sheet':'sheet paper'}>
      <div className="paper">DISMAT · Micropali · Minuta di campo · {fields.map(f=>f+' '+(data[f]||'—')+(f.startsWith('P')?' kN':'')).join(' · ')}</div>
      <h3>Ciclo {s.cycle} · {i+1}/25 · {s.label} · {format(target(s,data))} kN · {barLabel(target(s,data),data)} (teorici)</h3>
      <table><thead><tr>{['Min','C1','C2','C3','Media'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{times(data,i).map(t=>{
          const values=readings(data,i,t);
          return <tr key={t}><td>{t}′</td>{values.map((v,j)=><td key={j}>
            <span className="paper">{v||'—'}</span>
            {i===index && <input className="screen" aria-label={'C'+(j+1)+' a '+t+' minuti'} inputMode="decimal" value={v}
              aria-invalid={v!=='' && number(v)===null} onChange={e=>edit([i,t,j+1],e.target.value)}
              onKeyDown={e=>{if(e.key==='Enter'){
                const inputs=[...e.target.closest('table').querySelectorAll('input')];
                inputs[inputs.indexOf(e.target)+1]?.focus();
              }}}/>}</td>)}<td>{format(mean(values))}</td></tr>
        })}</tbody></table>
      {times(data,i).filter(t=>t>=15).map(t=>{
        const checks=[1,2,3].map(c=>variation(data,i,t,c));
        return <div key={t} style={{paddingBlock:6,fontSize:14}}>
          <b>Δ {t-15}–{t}′ · limite 0,025 mm per comparatore</b>
          <div>{checks.map((v,j)=>'C'+(j+1)+' '+(v===null?'—':
            v.delta.toLocaleString('it-IT',{minimumFractionDigits:3,maximumFractionDigits:8})+
            (v.within?' ✓':' oltre soglia'))).join(' · ')}</div>
          {checks.includes(null)?'Confronto incompleto':checks.every(v=>v.within)?
            'Tutti entro soglia':'Soglia superata'}
        </div>;
      })}
      <small>Letture e media in mm · tempi dal principio del gradino</small>
    </section>)}
    <div className="screen">
      <div className="actions">
        <button className="ghost" disabled={!index} onClick={()=>go(index-1)}>Precedente</button>
        <button className="ghost" onClick={addTime}>+ Lettura</button>
        <button disabled={index===plan.length-1} onClick={()=>go(index+1)}>Successivo →</button>
      </div>
      <details className="micro-setup"><summary>Elaborazioni · 25 gradini</summary>
        <p>La minuta A4 riporta l’ultima terna completa di ogni gradino. I tre fogli di dettaglio includono anche le letture aggiunte. Per aggiornare il grafico dopo una modifica, riesporta la prova.</p>
        <div className="micro-jump">{plan.map((s,i)=><button key={i} aria-pressed={i===index} onClick={()=>go(i)}>
          <b>{i+1}</b> · {progress[i]}/{times(data,i).length}
        </button>)}</div>
        <button className="xlsx" disabled={busy} onClick={exportExcel}>Scarica minuta Excel</button>
      </details>
      <p>Stabilizzazione e fine prova a cura del tecnico. Nessun arresto automatico o calcolo di Plim. Le righe aggiunte non modificano i tempi indicativi.</p>
    </div>
    <section className="chart-box">
      <div className="chart-title"><b>Carico e cedimento · {compare?'Comparatori':'Media per ciclo'}</b>
        <span>Zero iniziale meno lettura. Solo terne complete con carico definito. Le linee collegano i punti disponibili.</span>
      </div>
      <div className="row-actions screen"><button onClick={()=>setCompare(!compare)}>{compare?'Mostra cicli':'Confronta comparatori'}</button></div>
      {series.some(s=>s.points.some(p=>p.name!=='Zero iniziale')) ?
        <div className="chart"><LoadDisplacementChart result={{series}} compare /></div> :
        <p className="empty">Inserisci gli zeri, il carico e una terna di letture per visualizzare il grafico.</p>}
    </section>
  </main>
}
