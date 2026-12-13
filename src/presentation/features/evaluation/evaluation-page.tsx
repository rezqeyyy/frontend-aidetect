"use client";

import { useState } from "react";

import type { ArchitectureId, MetricKey } from "@/domain/entities/detection";
import type { DatasetId, EvaluationReport, ModelEvaluation } from "@/domain/entities/evaluation";
import { container } from "@/infrastructure/di/container";

import { Notice } from "../../components/notice";
import { PageIntro } from "../../components/page-intro";
import { cssVars } from "../../css-vars";
import { compact, num, pct, pctPm } from "../../format";
import { useAsync } from "../../hooks/use-async";
import { useTranslation } from "../../i18n/locale-provider";
import { DotPlot, LineChart, SERIES_VAR, type Series } from "./charts";

const METRICS: MetricKey[] = ["accuracy", "precision", "recall", "f1", "auc"];
const ORDER: ArchitectureId[] = ["cnn", "vit", "hybrid"];

export function EvaluationPage() {
  const { t } = useTranslation();
  const state = useAsync((signal) => container.getEvaluation.execute(signal));

  return (
    <div className="container">
      <PageIntro title={t.evaluation.title} lede={t.evaluation.lede} />
      {state.status === "loading" && <p className="muted">{t.evaluation.loading}</p>}
      {state.status === "error" && <Notice tone="error">{t.evaluation.unreachable}</Notice>}
      {state.status === "success" && (state.data ? <Report report={state.data} /> : <EmptyState />)}
    </div>
  );
}

function EmptyState() {
  const { t } = useTranslation();
  return (
    <section className="empty">
      <h2 className="empty__title">{t.evaluation.emptyTitle}</h2>
      <p>{t.evaluation.emptyBody}</p>
      {t.evaluation.emptySteps.length > 0 && (
        <ol className="empty__steps">
          {t.evaluation.emptySteps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Report({ report }: { report: EvaluationReport }) {
  const { t, locale } = useTranslation();
  const available = (["genimage", "cifake"] as DatasetId[]).filter((d) => report.models.some((m) => m.results[d]));
  const [dataset, setDataset] = useState<DatasetId>(available.includes(report.deployed.dataset) ? report.deployed.dataset : available[0]);
  const models = [...report.models].sort((a, b) => ORDER.indexOf(a.arch) - ORDER.indexOf(b.arch));
  const series: Series[] = models.map((m) => ({ id: m.arch, label: m.display_name }));
  const deployed = models.find((m) => m.arch === report.deployed.arch);
  const e = t.evaluation;

  return (
    <>
      <div className="segmented" role="tablist" aria-label={e.dataset}>
        {available.map((d) => (
          <button key={d} type="button" role="tab" aria-selected={dataset === d} className="segmented__btn" onClick={() => setDataset(d)}>
            {e.datasets[d]}
          </button>
        ))}
      </div>

      <section aria-labelledby="summary-title">
        <h2 id="summary-title" className="section-title">
          {e.summaryTitle}: {e.datasets[dataset]}
        </h2>
        <div className="table-scroll">
          <table className="table table--numeric">
            <thead>
              <tr>
                <th scope="col">{e.model}</th>
                {METRICS.map((k) => (
                  <th key={k} scope="col">
                    {e.metrics[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {models.map((m) => {
                const r = m.results[dataset];
                return (
                  <tr key={m.arch}>
                    <th scope="row">
                      <span className="legend__swatch" style={{ background: SERIES_VAR[m.arch] }} aria-hidden="true" />
                      {m.display_name}
                      {m.arch === report.deployed.arch && <span className="badge">{e.deployed}</span>}
                    </th>
                    {METRICS.map((k) => (
                      <td key={k}>{r ? pctPm(r[k].mean, r[k].std, locale) : "–"}</td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="eval-grid">
        <section className="panel" aria-labelledby="chart-title">
          <h2 id="chart-title" className="panel__title">
            {e.chartTitle}
          </h2>
          <DotPlot
            series={series}
            rows={METRICS.map((k) => ({
              label: e.metrics[k],
              points: models
                .filter((m) => m.results[dataset])
                .map((m) => {
                  const v = m.results[dataset]![k];
                  return { series: m.arch, mean: v.mean, std: v.std, text: pctPm(v.mean, v.std, locale) };
                }),
            }))}
          />
        </section>

        {deployed?.results[dataset] && (
          <section className="panel" aria-labelledby="cm-title">
            <h2 id="cm-title" className="panel__title">
              {e.confusionTitle}: {deployed.display_name}
            </h2>
            <ConfusionMatrix matrix={deployed.results[dataset]!.confusion_matrix} />
            <p className="panel__note">{e.confusionNote}</p>
          </section>
        )}
      </div>

      <Generalization report={report} models={models} />

      <section className="panel" aria-labelledby="robust-title">
        <h2 id="robust-title" className="panel__title">
          {e.robustnessTitle}
        </h2>
        <p className="panel__note">{e.robustnessNote}</p>
        <LineChart
          xLabel={e.quality}
          series={models.map((m) => ({
            id: m.arch,
            label: m.display_name,
            values: report.config.jpeg_qualities
              .filter((q) => m.robustness[String(q)])
              .map((q) => {
                const v = m.robustness[String(q)].accuracy;
                return { x: String(q), y: v.mean, text: pctPm(v.mean, v.std, locale) };
              }),
          }))}
        />
      </section>

      <section aria-labelledby="speed-title">
          <h2 id="speed-title" className="section-title">
            {e.speedTitle}
          </h2>
          <div className="table-scroll">
          <table className="table table--numeric">
            <thead>
              <tr>
                <th scope="col">{e.model}</th>
                <th scope="col">{t.model.params}</th>
                <th scope="col">
                  {e.gpu} ({e.ms})
                </th>
                <th scope="col">
                  {e.cpu} ({e.ms})
                </th>
              </tr>
            </thead>
            <tbody>
              {models.map((m) => (
                <tr key={m.arch}>
                  <th scope="row">{m.display_name}</th>
                  <td>{compact(m.parameters, locale)}</td>
                  <td>{m.inference_ms.gpu ? num(m.inference_ms.gpu.mean, locale, 1) : "–"}</td>
                  <td>{num(m.inference_ms.cpu.mean, locale, 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        </section>

        <PreviousStudies report={report} models={models} />

      <section aria-labelledby="setup-title">
        <h2 id="setup-title" className="section-title">
          {e.setupTitle}
        </h2>
        <dl className="facts facts--wide">
          <div>
            <dt>{e.setup.seeds}</dt>
            <dd>{report.config.seeds.join(", ")}</dd>
          </div>
          <div>
            <dt>{e.setup.epochs}</dt>
            <dd>{report.config.epochs}</dd>
          </div>
          <div>
            <dt>{e.setup.patience}</dt>
            <dd>{report.config.early_stopping_patience}</dd>
          </div>
          <div>
            <dt>{e.setup.batch}</dt>
            <dd>{report.config.batch_size}</dd>
          </div>
          <div>
            <dt>{e.setup.lr}</dt>
            <dd>{report.config.lr}</dd>
          </div>
          <div>
            <dt>{e.setup.optimizer}</dt>
            <dd>{report.config.optimizer}</dd>
          </div>
          {(Object.keys(report.datasets) as DatasetId[]).map((d) => {
            const s = report.datasets[d]!;
            return (
              <div key={d}>
                <dt>
                  {e.setup.split}: {e.datasets[d]}
                </dt>
                <dd>
                  {num(s.train, locale)} / {num(s.val, locale)} / {num(s.test, locale)}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="muted">
          {e.generatedAt}: {new Date(report.generated_at).toLocaleString(locale === "id" ? "id-ID" : "en-US")}
        </p>
      </section>
    </>
  );
}

function ConfusionMatrix({ matrix }: { matrix: [[number, number], [number, number]] }) {
  const { t, locale } = useTranslation();
  const e = t.evaluation;
  const labels = [e.real, e.ai];
  return (
    <div className="cm">
      <span className="cm__axis cm__axis--y">{e.actual}</span>
      <span className="cm__axis cm__axis--x">{e.predicted}</span>
      <div className="cm__grid">
        <span />
        {labels.map((l) => (
          <span key={l} className="cm__head">
            {l}
          </span>
        ))}
        {matrix.map((row, i) => {
          const total = row[0] + row[1] || 1;
          return [
            <span key={`h${i}`} className="cm__head">
              {labels[i]}
            </span>,
            ...row.map((v, j) => {
              const share = v / total;
              return (
                <span key={`${i}${j}`} className="cm__cell" data-correct={i === j} data-strong={share >= 0.5} style={cssVars({ "--share": share })}>
                  <strong>{pct(share, locale, 1)}</strong>
                  <small>{num(v, locale, 0)}</small>
                </span>
              );
            }),
          ];
        })}
      </div>
    </div>
  );
}

function Generalization({ report, models }: { report: EvaluationReport; models: ModelEvaluation[] }) {
  const { t, locale } = useTranslation();
  const e = t.evaluation;
  const gens = Object.keys(models[0]?.generalization ?? {});
  if (!gens.length) return null;
  const note = e.generalizationNote.replace("{gens}", report.generalization_train_generators.join(", "));

  return (
    <section aria-labelledby="gen-title">
      <h2 id="gen-title" className="section-title">
        {e.generalizationTitle}
      </h2>
      <p className="section-lede">{note}</p>
      <div className="table-scroll">
        <table className="table table--numeric table--heat">
          <thead>
            <tr>
              <th scope="col">{e.model}</th>
              {gens.map((g) => {
                const seen = models[0].generalization[g].seen_in_training;
                return (
                  <th key={g} scope="col">
                    {g}
                    <span className={`tag ${seen ? "tag--seen" : "tag--unseen"}`}>{seen ? e.seen : e.unseen}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {models.map((m) => (
              <tr key={m.arch}>
                <th scope="row">{m.display_name}</th>
                {gens.map((g) => {
                  const v = m.generalization[g]?.accuracy;
                  return (
                    <td key={g} style={v ? cssVars({ "--heat": Math.max(0, (v.mean - 0.5) / 0.5) }) : undefined}>
                      {v ? pct(v.mean, locale, 1) : "–"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PreviousStudies({ report, models }: { report: EvaluationReport; models: ModelEvaluation[] }) {
  const { t, locale } = useTranslation();
  const e = t.evaluation;
  const hybrid = models.find((m) => m.arch === "hybrid");
  const ours = (["cifake", "genimage"] as DatasetId[])
    .filter((d) => hybrid?.results[d])
    .map((d) => ({ study: e.thisWork, method: hybrid!.display_name, dataset: d, accuracy: hybrid!.results[d]!.accuracy.mean, ours: true }));
  const rows = [...report.previous_studies.map((s) => ({ ...s, ours: false })), ...ours];

  return (
    <section aria-labelledby="prev-title">
      <h2 id="prev-title" className="section-title">
        {e.previousTitle}
      </h2>
      <div className="table-scroll">
        <table className="table table--numeric">
          <thead>
            <tr>
              <th scope="col">{e.study}</th>
              <th scope="col">{e.method}</th>
              <th scope="col">{e.dataset}</th>
              <th scope="col">{e.metrics.accuracy}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className={r.ours ? "is-ours" : undefined}>
                <th scope="row">{r.study}</th>
                <td>{r.method}</td>
                <td>{e.datasets[r.dataset]}</td>
                <td>{pct(r.accuracy, locale, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
