// Browser image compression mirroring the Android ImageCompressionUtil:
// - Target longest side 1500px (min 900px), JPEG output
// - Target file size <= 512 KB by stepping quality 90% -> 10%
// - If the original is already 256-512 KB, return it unchanged
// EXIF orientation is applied via createImageBitmap({ imageOrientation: 'from-image' }).

const MAX_DIMENSION = 1500;
const MIN_DIMENSION = 900;
const MAX_FILE_SIZE = 512 * 1024;
const MIN_FILE_SIZE = 256 * 1024;

function calculateScaleFactor(width: number, height: number): number {
  const maxDim = Math.max(width, height);
  const minDim = Math.min(width, height);

  if (maxDim <= MAX_DIMENSION && maxDim >= MIN_DIMENSION) return 1;
  if (maxDim > MAX_DIMENSION) return MAX_DIMENSION / maxDim;
  if (minDim < MIN_DIMENSION) {
    const scale = MIN_DIMENSION / minDim;
    return maxDim * scale > MAX_DIMENSION ? MAX_DIMENSION / maxDim : scale;
  }
  return 1;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/jpeg', quality));
}

export async function compressImage(file: File): Promise<File> {
  // Animated GIFs would lose animation via canvas; leave them untouched.
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;

  // Already within target size range -> no need to recompress.
  if (file.size >= MIN_FILE_SIZE && file.size <= MAX_FILE_SIZE) return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return file; // can't decode here; upload original
  }

  const scale = calculateScaleFactor(bitmap.width, bitmap.height);
  const targetW = Math.max(1, Math.round(bitmap.width * scale));
  const targetH = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close?.();
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close?.();

  // Start at 0.85, NOT 0.9: Chrome/Safari disable JPEG chroma subsampling at
  // quality >= 0.9, which produces much larger (4:4:4) files than Android's
  // libjpeg at quality 90 (which uses 4:2:0). Starting at 0.85 keeps 4:2:0 so
  // output sizes match the mobile app for comparable visual quality.
  let quality = 0.85;
  let blob = await canvasToBlob(canvas, quality);
  while (blob && blob.size > MAX_FILE_SIZE && quality > 0.1) {
    quality = Math.round((quality - 0.1) * 10) / 10;
    blob = await canvasToBlob(canvas, quality);
  }

  // Fall back to original if compression failed or produced a larger file.
  if (!blob || blob.size >= file.size) return file;

  const newName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], newName, { type: 'image/jpeg' });
}
