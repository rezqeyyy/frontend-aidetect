"use client";

import { useRef, useState, type DragEvent } from "react";

import { ACCEPTED_EXTENSIONS } from "@/application/validation/image-file-rules";
import type { RegionAnalysis } from "@/domain/entities/detection";

import { cssVars } from "../../css-vars";
import { useTranslation } from "../../i18n/locale-provider";
import { heatAlpha } from "./annotate";

const GRID = 14; // 14 x 14 = 196 feature tokens, as in the hybrid model

interface SpecimenProps {
  previewUrl: string | null;
  fileName: string | null;
  scanning: boolean;
  onFile: (file: File) => void;
  /** What to display; defaults to previewUrl. Null while there is nothing displayable yet. */
  imageUrl?: string | null;
  onImageError?: (url: string) => void;
  /** Region analysis of the finished result, drawn over the photo. */
  analysis?: RegionAnalysis | null;
  showMap?: boolean;
  activeRegion?: number | null;
}

/** The image under examination: a drop target when empty, the photo with the token grid when filled. */
export function Specimen({
  previewUrl,
  imageUrl,
  onImageError,
  fileName,
  scanning,
  onFile,
  analysis = null,
  showMap = true,
  activeRegion = null,
}: SpecimenProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [natural, setNatural] = useState<{ url: string; w: number; h: number } | null>(null);
  const shown = imageUrl === undefined ? previewUrl : imageUrl;
  const size = natural && natural.url === shown ? natural : null;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const canShow = shown !== null && failedUrl !== shown;

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      className="specimen"
      data-dragging={dragging}
      data-filled={Boolean(previewUrl)}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />

      {previewUrl ? (
        <figure className="specimen__figure">
          <div className="specimen__frame">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {canShow ? (
              <img
                key={shown}
                src={shown}
                alt={fileName ?? ""}
                className="specimen__img"
                onLoad={(e) => setNatural({ url: shown, w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
                onError={() => {
                  setFailedUrl(shown);
                  onImageError?.(shown);
                }}
              />
            ) : (
              <p className="specimen__nopreview">{scanning ? t.detect.previewPending : t.detect.previewUnavailable}</p>
            )}
            {analysis && size && (
              <RegionOverlay analysis={analysis} width={size.w} height={size.h} showMap={showMap} active={activeRegion} />
            )}
            <div className="token-grid" data-scanning={scanning} aria-hidden="true">
              {Array.from({ length: GRID * GRID }, (_, i) => (
                <span key={i} style={cssVars({ "--d": `${((i % GRID) + Math.floor(i / GRID)) * 28}ms` })} />
              ))}
            </div>
          </div>
          <figcaption className="specimen__caption">
            <span className="specimen__filename">{fileName}</span>
            {scanning && <span>{t.detect.gridCaption}</span>}
          </figcaption>
        </figure>
      ) : (
        <button type="button" className="dropzone" onClick={() => inputRef.current?.click()}>
          <span className="dropzone__grid" aria-hidden="true">
            {Array.from({ length: 49 }, (_, i) => (
              <span key={i} />
            ))}
          </span>
          <span className="dropzone__title">{t.detect.dropTitle}</span>
          <span className="dropzone__hint">{t.detect.dropHint}</span>
          <span className="button button--primary dropzone__cta">{t.detect.browse}</span>
          <span className="dropzone__formats">{t.detect.formats}</span>
        </button>
      )}
    </div>
  );
}

interface RegionOverlayProps {
  analysis: RegionAnalysis;
  width: number;
  height: number;
  showMap: boolean;
  active: number | null;
}

/**
 * Heat map (one cell per 16 x 16 patch) and numbered region boxes. The SVG uses the photo's own
 * pixel size as viewBox with "meet", so it lines up exactly with the object-fit: contain image.
 */
function RegionOverlay({ analysis, width, height, showMap, active }: RegionOverlayProps) {
  const { rows, cols, values } = analysis.heatmap;
  const cw = width / cols;
  const ch = height / rows;
  const font = Math.max(width, height) * 0.034;
  return (
    <svg className="region-overlay" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      {showMap && (
        <g className="region-overlay__heat">
          {values.flatMap((row, r) =>
            row.map((p, c) => {
              const a = heatAlpha(p, analysis.threshold);
              return a ? <rect key={`${r}-${c}`} x={c * cw} y={r * ch} width={cw + 0.5} height={ch + 0.5} fillOpacity={a} /> : null;
            }),
          )}
        </g>
      )}
      {analysis.regions.map((reg, i) => {
        const x = reg.box.x * width;
        const y = reg.box.y * height;
        return (
          <g key={i} className="region-overlay__box" data-active={active === i} data-dim={active !== null && active !== i}>
            <rect className="region-overlay__halo" x={x} y={y} width={reg.box.w * width} height={reg.box.h * height} vectorEffect="non-scaling-stroke" />
            <rect className="region-overlay__line" x={x} y={y} width={reg.box.w * width} height={reg.box.h * height} vectorEffect="non-scaling-stroke" />
            <text x={x + font * 0.35} y={y + font * 1.05} fontSize={font} strokeWidth={font * 0.28}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
