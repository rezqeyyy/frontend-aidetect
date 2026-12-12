import { DetectionError } from "@/domain/errors";

export const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_EXTENSIONS = ".jpg,.jpeg,.png,.webp";
export const MAX_FILE_MB = 10;

/** Same rules as the backend, checked first so the user gets instant feedback. */
export function validateImageFile(file: File): void {
  if (file.size === 0) throw new DetectionError("empty_file");
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new DetectionError("file_too_large");
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) throw new DetectionError("unsupported_format");
}
