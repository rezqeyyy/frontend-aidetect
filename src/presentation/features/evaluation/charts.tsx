"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { ArchitectureId } from "@/domain/entities/detection";

/** Series colour follows the model, never its rank (CSS vars defined in globals.css). */
export const SERIES_VAR: Record<ArchitectureId, string> = {
  hybrid: "var(--series-hybrid)",
  cnn: "var(--series-cnn)",
  vit: "var(--series-vit)",
};

export interface Series {
  id: ArchitectureId;
  label: string;
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <ul className="legend">
      {series.map((s) => (
        <li key={s.id}>
          <span className="legend__swatch" style={{ background: SERIES_VAR[s.id] }} aria-hidden="true" />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

interface Tip {
  x: number;
  y: number;
  content: ReactNode;
}

function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);
  const node = tip && (
    <div className="chart-tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
      {tip.content}
    </div>
  );
  return { setTip, node };
}

const niceFloor = (v: number) => Math.max(0, Math.floor(v * 20) / 20);

/* ---------------------------------------------------------------- dot plot */

export interface DotRow {
  label: string;
  points: { series: ArchitectureId; mean: number; std: number; text: string }[];
}

/**
 * Mean ± std per metric. Dots instead of bars because every value sits near 1:
 * bars would need a truncated baseline to show the gaps.
 */
export function DotPlot({ rows, series }: { rows: DotRow[]; series: Series[] }) {
  const { setTip, node } = useTip();
  const all = rows.flatMap((r) => r.points.map((p) => p.mean - p.std));
  const min = niceFloor(Math.min(...all, 1) - 0.02);
  const ticks = Array.from({ length: Math.round((1 - min) / 0.05) + 1 }, (_, i) => +(min + i * 0.05).toFixed(2));
  const pos = (v: number) => `${((Math.min(1, Math.max(min, v)) - min) / (1 - min)) * 100}%`;
  const labelOf = (id: ArchitectureId) => series.find((s) => s.id === id)?.label ?? id;

  return (
    <div className="dotplot" onMouseLeave={() => setTip(null)}>
      <Legend series={series} />
      <div className="dotplot__body">
        {rows.map((row) => (
          <div key={row.label} className="dotplot__row">
            <span className="dotplot__label">{row.label}</span>
            <div className="dotplot__track">
              {ticks.map((t) => (
                <span key={t} className="dotplot__grid" style={{ left: pos(t) }} />
              ))}
              {row.points.map((p, i) => (
                <div
                  key={p.series}
                  className="dotplot__point"
                  style={{ top: `${25 + i * 25}%` }}
                  tabIndex={0}
                  aria-label={`${row.label}, ${labelOf(p.series)}: ${p.text}`}
                  onMouseEnter={(e) => {
                    const box = (e.currentTarget.closest(".dotplot") as HTMLElement).getBoundingClientRect();
                    const r = e.currentTarget.querySelector(".dotplot__dot")!.getBoundingClientRect();
                    setTip({ x: r.left - box.left + r.width / 2, y: r.top - box.top, content: <TipBody color={SERIES_VAR[p.series]} title={labelOf(p.series)} rows={[[row.label, p.text]]} /> });
                  }}
                  onFocus={(e) => {
                    const box = (e.currentTarget.closest(".dotplot") as HTMLElement).getBoundingClientRect();
                    const r = e.currentTarget.querySelector(".dotplot__dot")!.getBoundingClientRect();
                    setTip({ x: r.left - box.left + r.width / 2, y: r.top - box.top, content: <TipBody color={SERIES_VAR[p.series]} title={labelOf(p.series)} rows={[[row.label, p.text]]} /> });
                  }}
                  onBlur={() => setTip(null)}
                >
                  <span className="dotplot__whisker" style={{ left: pos(p.mean - p.std), width: `calc(${pos(p.mean + p.std)} - ${pos(p.mean - p.std)})`, background: SERIES_VAR[p.series] }} />
                  <span className="dotplot__dot" style={{ left: pos(p.mean), background: SERIES_VAR[p.series] }} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="dotplot__row dotplot__row--axis" aria-hidden="true">
          <span />
          <div className="dotplot__axis">
            {ticks.map((t) => (
              <span key={t} style={{ left: pos(t) }}>
                {Math.round(t * 100)}%
              </span>
            ))}
          </div>
        </div>
      </div>
      {node}
    </div>
  );
}

function TipBody({ color, title, rows }: { color: string; title: string; rows: [string, string][] }) {
  return (
    <>
      <span className="chart-tip__title">
        <span className="legend__swatch" style={{ background: color }} aria-hidden="true" />
        {title}
      </span>
      {rows.map(([k, v]) => (
        <span key={k} className="chart-tip__row">
          <span>{k}</span>
          <strong>{v}</strong>
        </span>
      ))}
    </>
  );
}

/* -------------------------------------------------------------- line chart */

export interface LineSeries extends Series {
  values: { x: string; y: number; text: string }[];
}

export function LineChart({ series, xLabel }: { series: LineSeries[]; xLabel: string }) {
  const { setTip, node } = useTip();
  const [hover, setHover] = useState<number | null>(null);
  // Draw at the real pixel width so text stays 12px on every screen.
  const wrapRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 280, L = 44, T = 16, B = 44;
  const R = Math.min(170, Math.max(...series.map((s) => s.label.length)) * 6.6 + 18);
  const xs = series[0]?.values.map((v) => v.x) ?? [];
  const ys = series.flatMap((s) => s.values.map((v) => v.y));
  const yMin = niceFloor(Math.min(...ys, 1) - 0.02);
  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((1 - yMin) * i) / 4);
  const x = (i: number) => L + (xs.length > 1 ? (i / (xs.length - 1)) * (W - L - R) : 0);
  const y = (v: number) => T + (1 - (v - yMin) / (1 - yMin)) * (H - T - B);

  const showTip = (i: number, target: SVGElement) => {
    const scale = 1;
    setHover(i);
    setTip({
      x: x(i) * scale,
      y: Math.min(...series.map((s) => y(s.values[i].y))) * scale,
      content: (
        <>
          <span className="chart-tip__title">
            {xLabel} {xs[i]}
          </span>
          {series.map((s) => (
            <span key={s.id} className="chart-tip__row">
              <span>
                <span className="legend__swatch" style={{ background: SERIES_VAR[s.id] }} aria-hidden="true" />
                {s.label}
              </span>
              <strong>{s.values[i].text}</strong>
            </span>
          ))}
        </>
      ),
    });
  };

  // Direct labels at line ends, nudged apart so they never overlap.
  const ends = series
    .map((s) => ({ s, y: y(s.values[s.values.length - 1].y) }))
    .sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 14);

  return (
    <div className="linechart" ref={wrapRef} onMouseLeave={() => { setTip(null); setHover(null); }}>
      <Legend series={series} />
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="linechart__svg" role="img" aria-label={series.map((s) => `${s.label}: ${s.values.map((v) => `${v.x} ${v.text}`).join(", ")}`).join("; ")}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="linechart__grid" />
            <text x={L - 8} y={y(t)} dy="0.32em" textAnchor="end" className="linechart__tick">
              {Math.round(t * 100)}%
            </text>
          </g>
        ))}
        {xs.map((v, i) => (
          <text key={v} x={x(i)} y={H - B + 20} textAnchor="middle" className="linechart__tick">
            {v}
          </text>
        ))}
        <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" className="linechart__axis-label">
          {xLabel}
        </text>
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} className="linechart__crosshair" />}
        {series.map((s) => (
          <g key={s.id}>
            <polyline
              fill="none"
              stroke={SERIES_VAR[s.id]}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
              points={s.values.map((v, i) => `${x(i)},${y(v.y)}`).join(" ")}
            />
            {s.values.map((v, i) => (
              <circle key={v.x} cx={x(i)} cy={y(v.y)} r={4} fill={SERIES_VAR[s.id]} className="linechart__dot" />
            ))}
          </g>
        ))}
        {ends.map(({ s, y: ly }) => (
          <text key={s.id} x={W - R + 10} y={ly} dy="0.32em" className="linechart__end-label">
            {s.label}
          </text>
        ))}
        {xs.map((v, i) => (
          <rect
            key={v}
            x={x(i) - (W - L - R) / Math.max(1, xs.length - 1) / 2}
            y={T}
            width={(W - L - R) / Math.max(1, xs.length - 1)}
            height={H - T - B}
            fill="transparent"
            tabIndex={0}
            aria-label={`${xLabel} ${v}`}
            onMouseEnter={(e) => showTip(i, e.currentTarget)}
            onFocus={(e) => showTip(i, e.currentTarget)}
          />
        ))}
      </svg>
      {node}
    </div>
  );
}
