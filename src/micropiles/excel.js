import ExcelJS from 'exceljs';
import {pressure,capacity,plan,number,target,variation,chartSeries,times,readings} from './plan.js';

function barCell(load,data){
  return capacity(data) && load>capacity(data)?'Oltre':pressure(load,data);
}
function plot(data) {
  const series=chartSeries(data);
  const points=series.flatMap(s=>s.points);
  if(points.length<2) return null;
  const canvas=document.createElement('canvas');
  canvas.width=1600; canvas.height=640;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,1600,640);
  const max=Math.max(1,...points.map(p=>p.x));
  const minY=Math.min(0,...points.map(p=>p.y));
  const maxY=Math.max(0,...points.map(p=>p.y));
  const range=maxY-minY||1;
  ctx.font='25px Arial';
  ctx.textAlign='center';
  for(let i=0;i<=5;i++){
    const x=155+i*270,y=95+i*90;
    ctx.strokeStyle='#dbdfe3';
    ctx.beginPath();ctx.moveTo(x,95);ctx.lineTo(x,545);
    ctx.moveTo(155,y);ctx.lineTo(1505,y);ctx.stroke();
    ctx.fillStyle='#28343e';
    ctx.fillText((max*i/5).toLocaleString('it-IT'),x,76);
    ctx.fillText((minY+range*i/5).toFixed(3).replace('.',','),75,y+9);
  }
  ctx.fillText('Carico [kN]',830,28);
  ctx.fillText('Cedimento [mm] ↓',200,610);
  series.forEach(({name,points},i)=>{
    ctx.strokeStyle=ctx.fillStyle=['#235793','#b84621','#067462'][i];
    ctx.lineWidth=4;ctx.beginPath();
    for(const p of points){
      const x=155+p.x/max*1350,y=95+(p.y-minY)/range*450;
      ctx.lineTo(x,y);ctx.fillRect(x-4,y-4,8,8);
    }
    ctx.stroke();ctx.fillText('■  '+name,650+300*i,610);
  });
  return canvas.toDataURL();
}

function page(book,name,widths,repeat){
  const sheet=book.addWorksheet(name,{views:[{showGridLines:false,state:'frozen',ySplit:repeat}],
    pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:repeat===6?1:0,
      printTitlesRow:'1:'+repeat,margins:{left:.3,right:.3,top:.35,bottom:.4,header:.1,footer:.2}}});
  widths.forEach((width,i)=>sheet.getColumn(i+1).width=width);
  sheet.headerFooter.oddFooter='&LDISMAT   /   '+name+'&R&P / &N';
  return (cells,kind='')=>{
    const row=sheet.addRow(cells);
    if(cells.length===1) sheet.mergeCells(row.number,1,row.number,widths.length);
    row.height=kind==='title'?24:kind==='text'?25:15;
    for(let i=1;i<=widths.length;i++){
      const c=row.getCell(i);
      c.font={name:'Arial',size:kind==='title'?12:8,bold:!!kind,color:{argb:'FF24282C'}};
      c.alignment={horizontal:cells.length===1?'left':'center',vertical:'middle',wrapText:cells.length===1};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:kind==='title'?'FFFFE8A6':kind==='head'?'FFE1E5E8':row.number%2?'FFF5F6F7':'FFFFFFFF'}};
      if(typeof c.value==='number' && i>=4)c.numFmt='0.000';
    }
    return row;
  };
}
export function workbook(data,chart=plot(data)){
  const book=new ExcelJS.Workbook();
  const summary=page(book,'Minuta',[5,6,21,10,10,6,9,9,9,10],6);
  const id=[data.Commessa,data.Micropalo,data.Data].map(v=>v||'—').join('   /   ');
  const zeros=[1,2,3].map(c=>number(data['zero'+c]));
  const rows=plan.flatMap((step,i)=>times(data,i).map(t=>{
    const raw=readings(data,i,t).map(number);
    const delta=raw.map((v,j)=>v===null||zeros[j]===null?null:zeros[j]-v);
    return {step,i,t,raw,delta,load:target(step,data),s:delta.includes(null)?null:delta.reduce((a,b)=>a+b,0)/3};
  }));
  const count=rows.filter(r=>r.s!==null&&r.load!==null).length;
  summary(['DISMAT    /    PROVA DI CARICO SU MICROPALO    •    MINUTA'],'title');
  summary(['Commessa / Micropalo / Data     '+id],'text');
  summary([['Pes','Pprova'].map(k=>k+'   '+(data[k]||'—')+' kN').join('       ')+'       Zeri C1 / C2 / C3 [mm]    '+zeros.map(v=>v??'—').join(' / ')]);
  summary([count+' / '+rows.length+' terne elaborabili    •    '+(count<rows.length?'DATI PARZIALI':'Letture complete')+'    •    Ultima terna completa per gradino, cedimenti in mm']);
  summary(['Martinetto   '+(data.jackLoad||'—')+' '+(data.jackUnit||'kN')+' a '+(data.jackBar||'—')+' bar    •    Pressioni teoriche    •    Note    '+(data.Note||'—')],'text');
  summary(['N.','Ciclo','Fase','kN','bar','min','s1','s2','s3','s medio'],'head');
  plan.forEach((step,i)=>{
    const last=rows.filter(r=>r.i===i&&!r.raw.includes(null)).at(-1);
    const row=summary([i+1,step.cycle,step.label,target(step,data),barCell(target(step,data),data),last?.t??null,...(last?.delta??[null,null,null]),last?.s??null]);
    row.getCell(5).numFmt='0.00';row.getCell(6).numFmt='General';
  });
  summary(['CARICO E CEDIMENTO MEDIO    /    Tutte le terne elaborabili in ordine di acquisizione'],'head');
  if(chart)book.getWorksheet('Minuta').addImage(book.addImage({base64:chart,extension:'png'}),'A33:J46');
  else summary(['Grafico non disponibile. Verificare zeri, carichi e letture.']);
  book.getWorksheet('Minuta').pageSetup.printArea='A1:J46';
  for(const cycle of [1,2,3]){
    const add=page(book,'Ciclo '+cycle,[4,15,5,9,9,9,9,9,9,8,8,8,12],4);
    add(['DISMAT    /    MICROPALI     •     CICLO '+cycle+'     /     '+id],'title');
    add(['C1–C3 = letture in mm     •     s = cedimento medio in mm     •     Δ = variazione assoluta a 15 min, limite 0,025 mm']);
    add(['Bar teorici. Celle vuote per dati mancanti o non applicabili. Valori e grafico fotografano i dati al momento dell’esportazione.'],'text');
    add(['N.','Fase','min','kN','bar','C1','C2','C3','s','Δ1','Δ2','Δ3','Verifica'],'head');
    for(const {step,i,t,raw,load,s} of rows.filter(r=>r.step.cycle===cycle)){
      const checks=[1,2,3].map(c=>variation(data,i,t,c));
      const status=t<15?'':checks.includes(null)?'Incompleto':checks.every(c=>c.within)?'Entro':'Oltre';
      const row=add([i+1,step.label.replace('Carico · ','C ').replace('Scarico · ','S '),t,load,barCell(load,data),...raw,s,...checks.map(c=>c?.delta??null),status]);
      row.getCell(5).numFmt='0.00';
      if(status==='Oltre')row.getCell(13).font={bold:true,color:{argb:'FFB03020'},size:8};
    }
  }
  return book;
}
export async function download(data){
  const bytes=await workbook(data).xlsx.writeBuffer();
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download='DISMAT-Micropalo-'+[data.Commessa,data.Micropalo,data.Data,data.id.slice(0,6)].filter(Boolean).join('-').replace(/[^a-z0-9_-]/gi,'_')+'.xlsx';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
