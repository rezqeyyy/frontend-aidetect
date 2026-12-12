"use client";

import { Notice } from "../../components/notice";
import { PageIntro } from "../../components/page-intro";
import { compact, pct } from "../../format";
import { useModelInfo } from "../../hooks/use-model-info";
import { useTranslation } from "../../i18n/locale-provider";

type BlockKey = "input" | "backbone" | "featureMap" | "projection" | "cls" | "encoder" | "head" | "output";

export function ModelPage() {
  const { t } = useTranslation();
  const m = t.model;
  const rows = [m.rows.extractor, m.rows.global, m.rows.tokens, m.rows.classifier, m.rows.output];

  return (
    <div className="container">
      <PageIntro title={m.title} lede={m.lede} />

      <section className="arch" aria-labelledby="arch-title">
        <h2 id="arch-title" className="section-title">
          {m.diagramTitle}
        </h2>
        <div className="arch__diagram">
          <Block k="input" tone="io" />
          <div className="arch__group arch__group--cnn">
            <p className="arch__group-label">{m.cnnPart}</p>
            <Block k="backbone" tone="cnn" />
            <Block k="featureMap" tone="cnn" />
          </div>
          <div className="arch__group arch__group--tf">
            <p className="arch__group-label">{m.transformerPart}</p>
            <Block k="projection" tone="tf" />
            <Block k="cls" tone="tf" />
            <Block k="encoder" tone="tf" />
          </div>
          <Block k="head" tone="head" />
          <Block k="output" tone="io" />
        </div>
      </section>

      <section aria-labelledby="compare-title">
        <h2 id="compare-title" className="section-title">
          {m.compareTitle}
        </h2>
        <p className="section-lede">{m.compareLede}</p>
        <div className="table-scroll">
          <table className="table table--compare">
            <thead>
              <tr>
                <th scope="col">{m.columns.component}</th>
                <th scope="col">{m.columns.cnn}</th>
                <th scope="col">{m.columns.vit}</th>
                <th scope="col" className="is-highlight">
                  {m.columns.hybrid}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cnn, vit, hybrid]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{cnn}</td>
                  <td>{vit}</td>
                  <td className="is-highlight">{hybrid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DeployedModel />
    </div>
  );
}

function Block({ k, tone }: { k: BlockKey; tone: "io" | "cnn" | "tf" | "head" }) {
  const { t } = useTranslation();
  const [title, detail] = t.model.blocks[k];
  return (
    <div className={`arch__block arch__block--${tone}`}>
      <strong>{title}</strong>
      <span>{detail}</span>
    </div>
  );
}

function DeployedModel() {
  const { t, locale } = useTranslation();
  const state = useModelInfo();

  return (
    <section aria-labelledby="deployed-title">
      <h2 id="deployed-title" className="section-title">
        {t.model.deployedTitle}
      </h2>
      {state.status === "loading" && <p className="muted">{t.model.loading}</p>}
      {state.status === "error" && <Notice tone="error">{t.model.unreachable}</Notice>}
      {state.status === "success" &&
        (state.data.demoMode ? (
          <Notice tone="warning">{t.model.deployedDemo}</Notice>
        ) : (
          <dl className="facts facts--wide">
            <div>
              <dt>{t.detect.modelUsed}</dt>
              <dd>{state.data.displayName}</dd>
            </div>
            <div>
              <dt>{t.model.params}</dt>
              <dd>{compact(state.data.parameters, locale)}</dd>
            </div>
            <div>
              <dt>{t.model.trainedOn}</dt>
              <dd>{state.data.trainedOn ?? "–"}</dd>
            </div>
            <div>
              <dt>{t.model.seed}</dt>
              <dd>{state.data.seed ?? "–"}</dd>
            </div>
            {(["accuracy", "f1", "auc"] as const).map(
              (k) =>
                state.data.testMetrics[k] !== undefined && (
                  <div key={k}>
                    <dt>{t.evaluation.metrics[k]}</dt>
                    <dd>{pct(state.data.testMetrics[k]!, locale, 2)}</dd>
                  </div>
                ),
            )}
          </dl>
        ))}
    </section>
  );
}
