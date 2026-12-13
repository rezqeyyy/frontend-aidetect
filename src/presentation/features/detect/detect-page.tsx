"use client";

import { useCallback, useState } from "react";

import { Notice } from "../../components/notice";
import { useModelInfo } from "../../hooks/use-model-info";
import { useTranslation } from "../../i18n/locale-provider";
import { Specimen } from "./specimen";
import { useDetection } from "./use-detection";
import { VerdictPanel } from "./verdict-panel";

export function DetectPage() {
  const { t } = useTranslation();
  const { state, analyze, retry, reset } = useDetection();
  const model = useModelInfo();
  const demo = model.status === "success" && model.data.demoMode;

  const previewUrl = state.status === "idle" ? null : state.previewUrl;
  const fileName = state.status === "idle" ? null : state.fileName;
  const analysis = state.status === "done" ? state.result.analysis : null;

  // Some phones' browsers can't display certain photos (very large or special camera formats) even though
  // the server reads them fine. Then the server's small preview is shown instead, and used for the map,
  // the crops and the annotated download.
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const localBroken = previewUrl !== null && brokenUrl === previewUrl;
  const imageUrl = localBroken ? (state.status === "done" ? state.result.preview : null) : previewUrl;

  // Shared by the photo overlay and the region list (hovering a region highlights its box).
  const [showMap, setShowMap] = useState(true);
  const [active, setActive] = useState<{ url: string | null; index: number | null }>({ url: null, index: null });
  const activeRegion = active.url === previewUrl ? active.index : null;
  const setActiveRegion = useCallback((index: number | null) => setActive({ url: previewUrl, index }), [previewUrl]);
  const regionView = { showMap, toggleMap: () => setShowMap((v) => !v), active: activeRegion, setActive: setActiveRegion };

  return (
    <div className="container">
      <section className="hero">
        <h1 className="hero__title">{t.detect.title}</h1>
        <p className="hero__lede">{t.detect.lede}</p>
      </section>

      {demo && state.status !== "done" && <Notice tone="warning">{t.detect.demoBanner}</Notice>}

      <div className="workbench">
        <Specimen
          previewUrl={previewUrl}
          imageUrl={imageUrl}
          onImageError={(url) => {
            if (url === previewUrl) setBrokenUrl(url);
          }}
          fileName={fileName}
          scanning={state.status === "analyzing"}
          onFile={analyze}
          analysis={analysis}
          showMap={showMap}
          activeRegion={activeRegion}
        />
        <VerdictPanel state={state} imageUrl={imageUrl} onReset={reset} onRetry={retry} regionView={regionView} />
      </div>
      <p className="workbench__privacy">{t.detect.privacy}</p>

      <section className="steps" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title">
          {t.detect.howTitle}
        </h2>
        <ol className="steps__list">
          {t.detect.steps.map((s) => (
            <li key={s.title} className="steps__item">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
