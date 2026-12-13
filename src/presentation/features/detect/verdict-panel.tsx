"use client";

import { useEffect, useState } from "react";

import type { DetectionResult } from "@/domain/entities/detection";
import type { DetectionErrorCode } from "@/domain/errors";

import { Notice } from "../../components/notice";
import { num, pct } from "../../format";
import { useTranslation } from "../../i18n/locale-provider";
import { RegionPanel, type RegionView } from "./region-panel";
import type { DetectionState } from "./use-detection";

interface VerdictPanelProps {
  state: DetectionState;
  /** The image shown on the left (local file, or the server preview when the browser can't display it). */
  imageUrl: string | null;
  onReset: () => void;
  onRetry: () => void;
  regionView: RegionView;
}

export function VerdictPanel({ state, imageUrl, onReset, onRetry, regionView }: VerdictPanelProps) {
  const { t } = useTranslation();

  return (
    <section className="verdict" aria-live="polite" aria-busy={state.status === "analyzing"}>
      {state.status === "idle" && (
        <div className="verdict__idle">
          <h2 className="verdict__idle-title">{t.detect.idleTitle}</h2>
          <p>{t.detect.idleBody}</p>
          <ScalePreview />
        </div>
      )}

      {state.status === "analyzing" && <AnalyzingView key={state.previewUrl} />}

      {state.status === "error" && <ErrorView code={state.code} onRetry={onRetry} onReset={onReset} />}

      {state.status === "done" && (
        <ResultView result={state.result} imageUrl={imageUrl} fileName={state.fileName} regionView={regionView} onReset={onReset} />
      )}
    </section>
  );
}

function ScalePreview() {
  const { t } = useTranslation();
  return (
    <div className="scale scale--ghost" aria-hidden="true">
      <div className="scale__track" />
      <div className="scale__labels">
        <span>{t.detect.probReal}</span>
        <span>{t.detect.probAi}</span>
      </div>
    </div>
  );
}

interface ResultViewProps {
  result: DetectionResult;
  imageUrl: string | null;
  fileName: string;
  regionView: RegionView;
  onReset: () => void;
}

function ResultView({ result, imageUrl, fileName, regionView, onReset }: ResultViewProps) {
  const { t, locale } = useTranslation();
  const isAi = result.verdict === "ai_generated";
  const ai = result.probabilities.aiGenerated;

  return (
    <div className="verdict__result" data-verdict={result.verdict}>
      {result.model.demoMode && <Notice tone="warning">{t.detect.demoBanner}</Notice>}

      <p className="verdict__label">{isAi ? t.detect.verdictAi : t.detect.verdictReal}</p>
      <p className="verdict__confidence">
        <span className="verdict__number">{pct(result.confidence, locale, 1)}</span>
        <span className="verdict__confidence-label">{t.detect.confidence}</span>
      </p>

      <div className="scale" role="img" aria-label={`${t.detect.probReal} ${pct(1 - ai, locale)}, ${t.detect.probAi} ${pct(ai, locale)}`}>
        <div className="scale__track">
          <div className="scale__fill scale__fill--real" style={{ width: `${(1 - ai) * 100}%` }} />
          <div className="scale__fill scale__fill--ai" style={{ width: `${ai * 100}%` }} />
          <div className="scale__mid" />
        </div>
        <div className="scale__labels">
          <span>
            {t.detect.probReal} <strong>{pct(1 - ai, locale)}</strong>
          </span>
          <span>
            {t.detect.probAi} <strong>{pct(ai, locale)}</strong>
          </span>
        </div>
      </div>

      {result.analysis && <RegionPanel analysis={result.analysis} imageUrl={imageUrl} fileName={fileName} view={regionView} />}

      <dl className="facts">
        <div>
          <dt>{t.detect.modelUsed}</dt>
          <dd>{result.model.displayName}</dd>
        </div>
        <div>
          <dt>{t.detect.inferenceTime}</dt>
          <dd>{num(result.inferenceMs, locale, 0)} ms</dd>
        </div>
        {result.analysis && (
          <div>
            <dt>{t.detect.regions.time}</dt>
            <dd>{num(result.analysis.inferenceMs, locale, 0)} ms</dd>
          </div>
        )}
        <div>
          <dt>{t.detect.imageSize}</dt>
          <dd>
            {result.image.width} × {result.image.height}
          </dd>
        </div>
      </dl>

      <p className="verdict__caution">{t.detect.caution}</p>
      <button type="button" className="button button--secondary" onClick={onReset}>
        {t.detect.checkAnother}
      </button>
    </div>
  );
}

function ErrorView({ code, onRetry, onReset }: { code: DetectionErrorCode; onRetry: () => void; onReset: () => void }) {
  const { t } = useTranslation();
  const canRetry = code === "network" || code === "server";
  return (
    <div className="verdict__error">
      <Notice tone="error">{t.detect.errors[code]}</Notice>
      <div className="button-row">
        {canRetry && (
          <button type="button" className="button button--primary" onClick={onRetry}>
            {t.detect.tryAgain}
          </button>
        )}
        <button type="button" className="button button--secondary" onClick={onReset}>
          {t.detect.checkAnother}
        </button>
      </div>
    </div>
  );
}

/** Spinner, plus an explanation once the wait gets long (sleeping free server, big photo). */
function AnalyzingView() {
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="verdict__analyzing">
      <div className="verdict__analyzing-row">
        <span className="spinner" aria-hidden="true" />
        <p>{t.detect.analyzing}</p>
      </div>
      {slow && <p className="verdict__slow">{t.detect.slowHint}</p>}
    </div>
  );
}
