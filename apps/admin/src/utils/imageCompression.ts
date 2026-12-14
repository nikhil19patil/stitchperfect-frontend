// Browser image compression mirroring the Android ImageCompressionUtil (the same
// logic used for order images in the measurements frontend):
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

// Formats a browser can render directly in an <img> (so we can skip re-encoding).
// HEIC/HEIF from iOS cameras are NOT here: they must be converted to JPEG so the
// preview renders and the backend (JPEG/PNG/GIF/WebP only) accepts them.
const RENDERABLE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export async function compressImage(file: File): Promise<File> {
  // Animated GIFs would lose animation via canvas; leave them untouched.
  if (file.type === 'image/gif') return file;

  // Already a web-renderable type AND within target size range -> no recompress.
  // (HEIC/HEIF always fall through to be converted to JPEG below.)
  if (RENDERABLE_TYPES.includes(file.type) && file.size >= MIN_FILE_SIZE && file.size <= MAX_FILE_SIZE) {
    return file;
  }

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

  if (!blob) return file; // encoding failed; upload original

  // For web-renderable originals, keep the original if our JPEG isn't smaller.
  // For non-renderable originals (HEIC/HEIF), ALWAYS use the JPEG — even if larger —
  // so the preview renders and the backend (JPEG/PNG/GIF/WebP) accepts it.
  const originalIsRenderable = RENDERABLE_TYPES.includes(file.type);
  if (originalIsRenderable && blob.size >= file.size) return file;

  const newName = file.name.replace(/\.[^.]+$/, '') + '.jpg';
  return new File([blob], newName, { type: 'image/jpeg' });
}

// Logo-specific compression with a TRANSPARENCY GUARD.
//
// Logos are often PNGs with a transparent background; the order-image path above
// re-encodes to JPEG, which has no alpha channel and would fill transparent areas
// with a solid (black) background — visible on bills/PDFs. So here we:
//   - JPEG input: can't be transparent -> identical order-image (JPEG) compression.
//   - PNG/WebP input: decode, resize, and inspect the alpha channel.
//       * opaque  -> reuse the JPEG path for maximum shrink (same as order images)
//       * has alpha -> re-encode as PNG (lossless, preserves transparency); keep the
//         original if the re-encode isn't smaller, so we never bloat a logo.
export async function compressLogo(file: File): Promise<File> {
  if (file.type === 'image/gif') return file;                 // leave animation intact
  if (file.type === 'image/jpeg') return compressImage(file); // JPEG never has alpha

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
    return compressImage(file);
  }
  ctx.drawImage(bitmap, 0, 0, targetW, targetH);
  bitmap.close?.();

  // Transparency guard: any non-opaque pixel -> keep an alpha-capable format.
  let hasAlpha = false;
  try {
    const { data } = ctx.getImageData(0, 0, targetW, targetH);
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 255) { hasAlpha = true; break; }
    }
  } catch {
    hasAlpha = true; // getImageData can throw on a tainted canvas; assume alpha to be safe
  }

  if (!hasAlpha) return compressImage(file); // opaque -> standard JPEG shrink

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png'),
  );
  if (!blob || blob.size >= file.size) return file; // never bloat a logo
  const newName = file.name.replace(/\.[^.]+$/, '') + '.png';
  return new File([blob], newName, { type: 'image/png' });
}
