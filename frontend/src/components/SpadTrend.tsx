import { useMemo } from 'react';
import type { Tree } from '../api';
import { fieldHistory, formatDay, formatSpad } from '../fieldData';

export function SpadTrend({ trees, year, selected }: { trees: Tree[]; year: string; selected: string }) {
  const series = useMemo(() => {
    const groups = new Map<string, number[]>();
    fieldHistory(trees.filter(t => !selected || t.tree_id === selected), year).forEach(o => {
      groups.set(o.date, [...(groups.get(o.date) || []), o.spad!]);
    });
    return [...groups].sort(([a],[b]) => a.localeCompare(b)).map(([date, values]) => ({
      date, value: values.reduce((a,b) => a+b, 0)/values.length
    }));
  }, [trees, year, selected]);
  const low = series.length ? Math.min(...series.map(p => p.value)) - 2 : 0;
  const high = series.length ? Math.max(...series.map(p => p.value)) + 2 : 1;
  const first = series.length ? Date.parse(series[0].date) : 0;
  const last = series.length ? Date.parse(series[series.length-1].date) : 0;
  const x = (d: string) => 60 + (Date.parse(d)-first)/(last-first || 1)*620;
  const y = (v: number) => 135 - (v-low)/(high-low)*110;
  return <section className="panel trend-panel">
    <div className="panel-heading"><div><h2>Évolution du SPAD</h2></div></div>
    {series.length < 2 ? <p className="panel-intro">{series.length === 1
      ? `Une seule date disponible · ${formatDay(series[0].date)} · SPAD ${formatSpad(series[0].value)}. Une autre mesure est nécessaire pour tracer une évolution.`
      : 'Aucune mesure SPAD disponible pour cette sélection.'}</p> : <div className="chart-wrap">
      <svg viewBox="0 0 740 175" role="img" aria-label="Évolution des mesures SPAD">
        {[low, (low+high)/2, high].map(v => <g key={v}><line x1="60" x2="680" y1={y(v)} y2={y(v)} stroke="#d8dfd0" strokeDasharray="4 4"/>
          <text className="axis" x="48" y={y(v)+4} textAnchor="end">{formatSpad(v)}</text></g>)}
        <polyline points={series.map(p => `${x(p.date)},${y(p.value)}`).join(' ')} fill="none" stroke="#476b36" strokeWidth="3"/>
        {series.map((p,i) => <g key={p.date}><circle cx={x(p.date)} cy={y(p.value)} r="5" fill="#476b36"><title>{formatDay(p.date)} · {formatSpad(p.value)}</title></circle>
          {(series.length <= 6 || i === 0 || i === series.length-1) && <text className="axis" x={x(p.date)} y="162" textAnchor="middle">{formatDay(p.date)}</text>}</g>)}
      </svg>
    </div>}
  </section>;
}
