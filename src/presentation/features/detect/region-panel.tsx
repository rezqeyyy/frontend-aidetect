"use client";

import { useEffect, useState } from "react";

import type { RegionAnalysis } from "@/domain/entities/detection";

import { fill, pct } from "../../format";
import { useTranslation } from "../../i18n/locale-provider";
import { cropRegions, downloadBlob, loadImage, renderAnnotated } from "./annotate";

export interface RegionView {
  showMap: boolean;
  toggleMap: () => void;
  active: number | null;
  setActive: (index: number | null) => void;
}

interface RegionPanelProps {
  analysis: RegionAnalysis;
  /** Image to crop from and annotate; null when the browser can't display this photo at all. */
  imageUrl: string | null;
  fileName: string;
  view: RegionView;
}

const baseName = (name: string) => name.replace(/\.[^.]+$/, "") || "image";

/** "Which part is AI?": 3-class pattern, AI area, cropped regions and the annotated download. */
export function RegionPanel({ analysis, imageUrl, fileName, view }: RegionPanelProps) {
  const { t, locale } = useTranslation();
  const L = t.detect.regions;
  const [crops, setCrops] = useState<{ url: string; images: string[] } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!imageUrl) return;
    let cancelled = false;
    loadImage(imageUrl)
      .then((img) => {
        if (!cancelled) setCrops({ url: imageUrl, images: cropRegions(img, analysis.regions) });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [imageUrl, analysis]);
  const thumbs = imageUrl && crops?.url === imageUrl ? crops.images : [];

  const p = analysis.probabilities;
  const parts = [
    { key: "real", value: p.real, label: L.classes.real },
    { key: "edited", value: p.edited, label: L.classes.edited },
    { key: "ai_generated", value: p.aiGenerated, label: L.classes.ai_generated },
  ] as const;

  const download = async () => {
    if (!imageUrl) return;
    setSaving(true);
    try {
      const img = await loadImage(imageUrl);
      const caption = `${L.verdicts[analysis.verdict]} · ${L.aiArea} ${pct(analysis.aiArea, locale, 0)}`;
      downloadBlob(await renderAnnotated(img, analysis, caption), `${baseName(fileName)}-${L.fileSuffix}.png`);
    } catch {
      // The browser couldn't decode this photo (e.g. very large); nothing to download.
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="regions" data-verdict={analysis.verdict} aria-labelledby="regions-title">
      <div className="regions__head">
        <h2 id="regions-title" className="regions__title">
          {L.title}
        </h2>
        <button type="button" className="switch" aria-pressed={view.showMap} onClick={view.toggleMap}>
          <span className="switch__track" aria-hidden="true" />
          {L.showMap}
        </button>
      </div>

      <p className="regions__verdict">{L.verdicts[analysis.verdict]}</p>

      <div className="split" role="img" aria-label={parts.map((x) => `${x.label} ${pct(x.value, locale)}`).join(", ")}>
        <div className="split__track">
          {parts.map((x) => (
            <span key={x.key} className={`split__part split__part--${x.key}`} style={{ flexGrow: Math.max(x.value, 0.0001) }} />
          ))}
        </div>
        <ul className="split__legend">
          {parts.map((x) => (
            <li key={x.key}>
              <span className={`split__dot split__part--${x.key}`} aria-hidden="true" />
              {x.label} <strong>{pct(x.value, locale)}</strong>
            </li>
          ))}
        </ul>
      </div>

      <dl className="facts facts--pair">
        <div>
          <dt>{L.aiArea}</dt>
          <dd>{pct(analysis.aiArea, locale, 1)}</dd>
        </div>
        <div>
          <dt>{L.regionsCount}</dt>
          <dd>{analysis.regions.length}</dd>
        </div>
      </dl>

      {analysis.regions.length > 0 ? (
        <>
          <p className="regions__hint">{L.hint}</p>
          <ol className="regions__list">
            {analysis.regions.map((r, i) => (
              <li
                key={i}
                className="region-card"
                tabIndex={0}
                data-active={view.active === i}
                onMouseEnter={() => view.setActive(i)}
                onMouseLeave={() => view.setActive(null)}
                onFocus={() => view.setActive(i)}
                onBlur={() => view.setActive(null)}
              >
                <span className="region-card__thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {thumbs[i] ? <img src={thumbs[i]} alt={fill(L.cropAlt, { n: i + 1 })} /> : null}
                  <span className="region-card__num" aria-hidden="true">
                    {i + 1}
                  </span>
                </span>
                <span className="region-card__body">
                  <strong>{fill(L.regionName, { n: i + 1 })}</strong>
                  <span>{fill(L.regionScore, { score: pct(r.score, locale, 0) })}</span>
                  <span>{fill(L.regionArea, { area: pct(r.area, locale, 1) })}</span>
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="regions__empty">{fill(L.none, { threshold: pct(analysis.threshold, locale, 0) })}</p>
      )}

      <button type="button" className="button button--secondary" onClick={download} disabled={saving || !imageUrl}>
        {saving ? L.saving : L.download}
      </button>
      <p className="regions__note">{L.note}</p>
    </section>
  );
}
