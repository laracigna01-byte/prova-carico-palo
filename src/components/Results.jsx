import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { T } from "../config/theme";
import { ResultCard } from "./Inputs";
import { fmt } from "../utils/formatters";

function Tip({ active, payload, compare = false }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;

  return (
    <div className="tip">
      <b>{p.name}</b>
      <br />
      {p.pressure != null && <>Pressione {fmt(p.pressure, 2)} bar<br /></>}
      Cedimento {fmt(p.y, 3)} mm
      <br />
      Carico {fmt(p.x, 2)} {compare ? "kN" : "daN"}
    </div>
  );
}

export function LoadDisplacementChart({ result, compare = false }) {
  const series = result.series;
  const points = series ? series.flatMap(s=>s.points) : compare ? (result.chartAll || []) : [...(result.chartExercise || []), ...(result.chartTest || [])];
  const maxLoad = Math.max(0, ...points.map(p => Number(p.x) || 0));
  const step = series ? Math.max(1,Math.ceil(maxLoad/4)) : maxLoad <= 5000 ? 1000 : maxLoad <= 10000 ? 2000 : 5000;
  const axisMax = Math.max(step, Math.ceil(maxLoad / step) * step);
  const ticks = Array.from({ length: Math.round(axisMax / step) + 1 }, (_, i) => i * step);
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 38, right: 18, bottom: 8, left: 20 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />

        <XAxis
          type="number"
          dataKey="x"
          name="Carico"
          unit={compare ? " kN" : " daN"}
          orientation="top"
          stroke={T.textMuted}
          domain={[0, axisMax]}
          ticks={ticks}
          allowDecimals={false}
          label={{
            value: compare ? "Carico [kN]" : "Carico [daN]",
            position: "insideTop",
            offset: -24,
          }}
        />

        <YAxis
          type="number"
          dataKey="y"
          name="Cedimento"
          unit=" mm"
          reversed
          stroke={T.textMuted}
          domain={[0, "dataMax"]}
          label={{
            value: "Spostamento [mm]",
            angle: -90,
            position: "insideLeft",
          }}
        />

        <Tooltip content={<Tip compare={compare} />} />
        <Legend />

        {series ? series.map(({name,points},i)=>{
          const color = [T.cycle1,T.cycle2,T.accentOrange][i];
          return <Scatter key={name} name={name} data={points} line={{stroke:color,strokeWidth:2}}
            isAnimationActive={false} fill={color}/>;
        }) : compare ? (
          <>
        <Scatter
          name="Comparatore 1"
          data={result.chartC1 || []}
          line={{ stroke: T.cycle1, strokeWidth: 2 }}
          fill={T.cycle1}
        />

        <Scatter
          name="Comparatore 2"
          data={result.chartC2 || []}
          line={{ stroke: T.cycle2, strokeWidth: 2 }}
          fill={T.cycle2}
        />

        <Scatter
          name="Comparatore 3"
          data={result.chartC3 || []}
          line={{ stroke: T.accentOrange, strokeWidth: 2 }}
          fill={T.accentOrange}
        />
          </>
        ) : (
          <>
            <Scatter name="Ciclo di esercizio" data={result.chartExercise || []}
              line={{ stroke: T.cycle1, strokeWidth: 2 }} fill={T.cycle1} />
            <Scatter name="Ciclo di collaudo" data={result.chartTest || []}
              line={{ stroke: T.cycle2, strokeWidth: 2 }} fill={T.cycle2} />
          </>
        )}
      </ScatterChart>
    </ResponsiveContainer>
  );
}

export function Results({ result, data, chartRef }) {
  return (
    <div>
      <div className="cards">
        <ResultCard
          label="Gradini rilevati"
          value={result.measuredCount}
          unit={`/${result.rows?.length || 0}`}
          color={T.accentBlue}
          sub="gradini con almeno una lettura utile"
        />

        <ResultCard
          label="Cedimento massimo"
          value={fmt(result.maxDisplacement, 3)}
          unit="mm"
          color={T.cycle1}
          sub="valore medio al carico massimo"
        />

        <ResultCard
          label="Residuo allo scarico"
          value={fmt(result.residual, 3)}
          unit="mm"
          color={T.accentOrange}
          sub="cedimento medio residuo"
        />

        <ResultCard
          label="Portata martinetto"
          value={fmt(data.jackCapacityTon || result.jackCapacityTon, 2)}
          unit="t"
          color={T.accentYellow}
          sub={`700 bar · ${fmt(result.pressureReferenceLoadKn, 2)} kN`}
        />
      </div>

      <div className="chart-box" ref={chartRef}>
        <div className="chart-title">
          <b>Grafico carico / cedimento</b>
          <span>
            Asse X = carico [daN], asse Y = spostamento medio [mm], crescente verso il basso.
            I cicli sono separati come nella minuta.
          </span>
        </div>

        {(result.chartExercise?.length || result.chartTest?.length) ? (
          <div className="chart">
            <LoadDisplacementChart result={result} />
          </div>
        ) : (
          <div className="empty">
            Inserisci almeno una lettura per generare il grafico.
          </div>
        )}
      </div>

      {result.chartAll?.length > 0 && (
        <details className="chart-box">
          <summary>Controllo tecnico: singoli comparatori</summary>
          <div className="chart" style={{ minHeight: 320 }}>
            <LoadDisplacementChart result={result} compare />
          </div>
        </details>
      )}

      <div className="table-box">
        <div className="table-title">
          Tabella carichi, pressioni e cedimenti
        </div>

        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>N.</th>
                <th>Ciclo</th>
                <th>%</th>
                <th>Pressione bar</th>
                <th>Carico kN</th>
                
                <th>Cedimento medio mm</th>
              </tr>
            </thead>

            <tbody>
              {result.rows.map((r) => (
                <tr key={r.key} className={r.unload ? "unload" : ""}>
                  <td>{r.stepNo}</td>
                  <td>{r.cycleLabel}</td>
                  <td>{r.label}</td>
                  <td>{fmt(r.pressure, 2)}</td>
                  <td>{fmt(r.load, 2)}</td>
                  
                  <td>{fmt(r.reading, 3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="note">
        <b>Nota tecnica:</b> la pressione viene calcolata automaticamente con
        la proporzione: portata del martinetto : 700 bar = carico del gradino :
        x. Le letture dei 3 comparatori sono manuali; il grafico principale utilizza lo spostamento medio delle letture disponibili;
        le letture successive sono facoltative.
      </div>
    </div>
  );
}