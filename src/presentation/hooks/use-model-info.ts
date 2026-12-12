"use client";

import { container } from "@/infrastructure/di/container";

import { useAsync } from "./use-async";

export function useModelInfo() {
  return useAsync((signal) => container.getModelInfo.execute(signal));
}
