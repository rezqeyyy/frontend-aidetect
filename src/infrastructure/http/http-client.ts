import { DetectionError, type DetectionErrorCode } from "@/domain/errors";

const KNOWN_CODES: DetectionErrorCode[] = ["empty_file", "file_too_large", "unsupported_format", "invalid_image"];

export class HttpClient {
  constructor(private readonly baseUrl: string) {}

  async request<T>(path: string, init?: RequestInit): Promise<T> {
    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, { ...init, headers: { Accept: "application/json", ...init?.headers } });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      throw new DetectionError("network");
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
      const code = KNOWN_CODES.find((c) => c === body?.error) ?? "server";
      throw new DetectionError(code, body?.message);
    }
    return (await res.json()) as T;
  }
}
