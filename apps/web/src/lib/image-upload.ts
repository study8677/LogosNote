export interface ImageDataUrl {
  imageUrl: string;
  base64: string;
}

/** Read an image file as a data URL, rejecting cleanly on read error or abort. */
export function readImageDataUrl(
  file: Blob,
  createReader: () => FileReader = () => new FileReader(),
): Promise<ImageDataUrl> {
  return new Promise((resolve, reject) => {
    const reader = createReader();
    let settled = false;

    const finishReject = (err: unknown) => {
      if (settled) return;
      settled = true;
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    reader.onload = () => {
      if (settled) return;
      if (typeof reader.result !== "string" || !reader.result.includes(",")) {
        finishReject(new Error("Invalid image data"));
        return;
      }
      settled = true;
      resolve({
        imageUrl: reader.result,
        base64: reader.result.split(",")[1] ?? "",
      });
    };

    reader.onerror = () => {
      finishReject(reader.error ?? new Error("Failed to read image"));
    };

    reader.onabort = () => {
      const abortErr = new Error("Image reading was aborted");
      abortErr.name = "AbortError";
      finishReject(abortErr);
    };

    try {
      reader.readAsDataURL(file);
    } catch (err) {
      finishReject(err);
    }
  });
}
