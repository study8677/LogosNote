import type { Settings } from "./settings";

export type ImageFileReader = Pick<
  FileReader,
  "result" | "onload" | "onerror" | "onabort" | "readAsDataURL"
>;

export type ImageUploadErrorKind = "read_error" | "read_aborted" | "save_error";

export interface ProcessImageUploadOptions {
  file: Blob;
  settings: Settings;
  createReader?: () => ImageFileReader;
  describeImage: (base64: string, settings: Settings) => Promise<string>;
  createNote: (content: string, type: "image", imageUrl: string) => Promise<void>;
  onStart: () => void;
  onFinish: () => void;
  onError: (kind: ImageUploadErrorKind) => void;
}

/**
 * Read a selected image file via FileReader and save it as a note,
 * always restoring UI controls on load, error, abort, or save failure.
 */
export function processImageUpload({
  file,
  settings,
  createReader = () => new FileReader(),
  describeImage,
  createNote,
  onStart,
  onFinish,
  onError,
}: ProcessImageUploadOptions): Promise<void> {
  onStart();
  const reader = createReader();

  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      onFinish();
      resolve();
    };

    reader.onload = async () => {
      try {
        const imageUrl = typeof reader.result === "string" ? reader.result : "";
        if (!imageUrl || !imageUrl.includes(",")) {
          onError("read_error");
          return;
        }
        const base64 = imageUrl.split(",")[1] ?? "";
        const description = await describeImage(base64, settings);
        await createNote(description, "image", imageUrl);
      } catch {
        onError("save_error");
      } finally {
        finish();
      }
    };

    reader.onerror = () => {
      onError("read_error");
      finish();
    };

    reader.onabort = () => {
      onError("read_aborted");
      finish();
    };

    try {
      reader.readAsDataURL(file);
    } catch {
      onError("read_error");
      finish();
    }
  });
}
