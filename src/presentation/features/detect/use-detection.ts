"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { DetectionResult } from "@/domain/entities/detection";
import { DetectionError, type DetectionErrorCode } from "@/domain/errors";
import { container } from "@/infrastructure/di/container";

export type DetectionState =
  | { status: "idle" }
  | { status: "analyzing"; previewUrl: string; fileName: string }
  | { status: "done"; previewUrl: string; fileName: string; result: DetectionResult }
  | { status: "error"; previewUrl: string | null; fileName: string | null; code: DetectionErrorCode };

export function useDetection() {
  const [state, setState] = useState<DetectionState>({ status: "idle" });
  const controllerRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);
  const lastFileRef = useRef<File | null>(null);

  const revoke = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };

  const analyze = useCallback(async (file: File) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    lastFileRef.current = file;

    revoke();
    const previewUrl = URL.createObjectURL(file);
    urlRef.current = previewUrl;
    setState({ status: "analyzing", previewUrl, fileName: file.name });

    try {
      const result = await container.detectImage.execute(file, controller.signal);
      if (!controller.signal.aborted) setState({ status: "done", previewUrl, fileName: file.name, result });
    } catch (err) {
      if (controller.signal.aborted) return;
      const code = err instanceof DetectionError ? err.code : "server";
      // Files rejected before upload have no meaningful preview.
      const keepPreview = code === "network" || code === "server";
      setState({ status: "error", previewUrl: keepPreview ? previewUrl : null, fileName: keepPreview ? file.name : null, code });
    }
  }, []);

  const retry = useCallback(() => {
    if (lastFileRef.current) void analyze(lastFileRef.current);
  }, [analyze]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    revoke();
    lastFileRef.current = null;
    setState({ status: "idle" });
  }, []);

  useEffect(() => () => {
    controllerRef.current?.abort();
    revoke();
  }, []);

  return { state, analyze, retry, reset };
}
