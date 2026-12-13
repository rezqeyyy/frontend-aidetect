/** Error codes shared by every layer; the UI maps each one to a translated message. */
export type DetectionErrorCode =
  | "empty_file"
  | "file_too_large"
  | "unsupported_format"
  | "invalid_image"
  | "network"
  | "timeout"
  | "server";

export class DetectionError extends Error {
  constructor(
    public readonly code: DetectionErrorCode,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "DetectionError";
  }
}
