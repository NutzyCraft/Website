const COMPRESSIBLE_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const MIN_BYTES_TO_COMPRESS = 150 * 1024;
const DEFAULT_MAX_DIMENSION = 1920;
const DEFAULT_QUALITY = 0.82;

export interface ImageCompressionOptions {
  maxDimension?: number;
  quality?: number;
}

/**
 * Compresses and resizes raster images (JPEG, PNG, WEBP) in the browser before upload.
 * Non-image files (PDF, PPT/PPTX), animated GIFs, small images (<150 KB), and cases
 * where compression does not reduce file size fall back to the original File.
 */
export async function compressImageIfNeeded(
  file: File,
  options: ImageCompressionOptions = {},
): Promise<File> {
  const mime = file.type.toLowerCase();
  if (!COMPRESSIBLE_IMAGE_TYPES.has(mime) || file.size < MIN_BYTES_TO_COMPRESS) {
    return file;
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? DEFAULT_QUALITY;

  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await loadImage(objectUrl);

    const { width: srcWidth, height: srcHeight } = img;
    if (!srcWidth || !srcHeight) {
      return file;
    }

    const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file;
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const outputMime = mime === 'image/jpeg' || mime === 'image/jpg' ? 'image/jpeg' : 'image/webp';
    let blob = await canvasToBlob(canvas, outputMime, quality);
    if (!blob && outputMime !== 'image/jpeg') {
      blob = await canvasToBlob(canvas, 'image/jpeg', quality);
    }
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const nextName = replaceExtension(file.name, ext);
    return new File([blob], nextName, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function replaceExtension(filename: string, ext: string): string {
  const dotIdx = filename.lastIndexOf('.');
  const base = dotIdx > 0 ? filename.slice(0, dotIdx) : filename;
  return `${base}.${ext}`;
}
