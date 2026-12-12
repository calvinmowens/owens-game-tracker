export const PLAYER_PHOTO_SIZE = 512;
export const PLAYER_PHOTO_MAX_BYTES = 2_500_000;
export const PLAYER_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

export function assertPlayerPhotoFile(file: File): void {
  if (file.size > PLAYER_PHOTO_MAX_BYTES) {
    throw new Error("Photo must be under 2.5 MB.");
  }
  // Some mobile browsers omit type — allow empty and let decode fail later.
  if (file.type && !PLAYER_PHOTO_TYPES.has(file.type) && !file.type.startsWith("image/")) {
    throw new Error("Choose an image file (JPEG, PNG, or WebP).");
  }
}

/**
 * Center-crop to a square, then scale to `size`×`size`.
 * Prefers WebP when the browser can encode it; otherwise JPEG.
 */
export async function cropImageToSquare(
  source: Blob,
  size = PLAYER_PHOTO_SIZE,
): Promise<Blob> {
  const bitmap = await loadImageBitmap(source);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    if (side <= 0) throw new Error("Could not read image.");
    const sx = Math.floor((bitmap.width - side) / 2);
    const sy = Math.floor((bitmap.height - side) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable.");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);

    const webp = await canvasToBlob(canvas, "image/webp", 0.9);
    if (webp && webp.size > 0) return webp;
    const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.9);
    if (!jpeg) throw new Error("Could not encode image.");
    return jpeg;
  } finally {
    bitmap.close();
  }
}

function loadImageBitmap(source: Blob): Promise<ImageBitmap> {
  return createImageBitmap(source);
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}
