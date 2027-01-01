const SENDABLE = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** Read a Blob as base64 (no "data:...;base64," prefix). */
function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * Shrink a photo so it uploads quickly and fits the server's size limit:
 * longest side at most `maxSide` px, re-encoded as JPEG.
 * If the browser can't decode the file (e.g. HEIC outside Safari), the
 * original is sent when it is a type the server accepts.
 * @returns {Promise<{ image: string, mediaType: string }>}
 */
export async function shrinkPhoto(file, { maxSide = 1600, quality = 0.85 } = {}) {
  try {
    const bitmap = await createImageBitmap(file);
    const scale  = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width  = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (!blob) throw new Error("encode failed");
    return { image: await toBase64(blob), mediaType: "image/jpeg" };
  } catch {
    if (!SENDABLE.includes(file.type)) {
      throw new Error("This photo format can't be read here. Try a JPG or PNG.");
    }
    return { image: await toBase64(file), mediaType: file.type };
  }
}
