import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const HEIC_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

const HEIC_NAME_REGEX = /\.(heic|heif)$/i;
type Heic2AnyResult = Blob | Blob[];
type Heic2AnyFn = (options: { blob: Blob; toType: string; quality?: number }) => Promise<Heic2AnyResult>;

function getBaseName(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  return dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
}

function isHeicLike(file: File): boolean {
  return HEIC_TYPES.has(file.type.toLowerCase()) || HEIC_NAME_REGEX.test(file.name);
}

async function convertHeicToJpeg(file: File): Promise<File | null> {
  try {
    const module = await import('heic2any');
    const heic2any = module.default as unknown as Heic2AnyFn;
    const converted = await heic2any({
      blob: file,
      toType: 'image/jpeg',
      quality: 0.92,
    });

    const blob = Array.isArray(converted) ? converted[0] : converted;
    if (!blob) {
      return null;
    }

    return new File([blob], `${getBaseName(file.name)}.jpg`, {
      type: 'image/jpeg',
      lastModified: Date.now(),
    });
  } catch {
    return null;
  }
}

function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };

    img.src = objectUrl;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode image.'));
        return;
      }
      resolve(blob);
    }, mimeType, quality);
  });
}

async function encodeWithinBudget(
  canvas: HTMLCanvasElement,
  mimeType: string,
  maxSizeBytes: number,
): Promise<Blob | null> {
  let high = 0.95;
  const fullQuality = await canvasToBlob(canvas, mimeType, high);
  if (fullQuality.size <= maxSizeBytes) return fullQuality;

  // Some browsers fall back to PNG, which ignores the quality setting.
  if (fullQuality.type !== mimeType) return null;

  let low = 0.01;
  let bestBlob = await canvasToBlob(canvas, mimeType, low);
  if (bestBlob.size > maxSizeBytes) return null;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const quality = (low + high) / 2;
    const blob = await canvasToBlob(canvas, mimeType, quality);
    if (blob.size <= maxSizeBytes) {
      bestBlob = blob;
      low = quality;
    } else {
      high = quality;
    }
  }

  return bestBlob;
}

// Keep the full frame. Reduce dimensions only when needed to encode the photo.
export async function processImageForUpload(file: File, maxSizeMB: number = 4): Promise<File> {
  const isHeic = isHeicLike(file);
  if (!file.type.startsWith('image/') && !isHeic) {
    throw new Error('Please upload a valid image file.');
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  const outputMime = 'image/webp';

  let image: HTMLImageElement;
  try {
    image = await loadImageFile(file);
  } catch {
    const convertedFile = isHeic ? await convertHeicToJpeg(file) : null;
    if (!convertedFile) {
      throw new Error('Could not open this photo. Try a JPEG, PNG, or WebP image.');
    }
    image = await loadImageFile(convertedFile);
  }

  if (file.size <= maxSizeBytes && /^(image\/jpeg|image\/png|image\/webp|image\/gif|image\/avif)$/i.test(file.type) && !isHeic) {
    return file;
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not prepare image for upload.');
  }

  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  // Bound canvas memory before drawing unusually large camera originals.
  const maxCanvasPixels = 16_000_000;
  const maxCanvasSide = 8192;
  let scale = Math.min(1, Math.sqrt(maxCanvasPixels / (width * height)), maxCanvasSide / Math.max(width, height));
  let bestBlob: Blob | null = null;

  try {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      canvas.width = Math.max(1, Math.floor(width * scale));
      canvas.height = Math.max(1, Math.floor(height * scale));

      try {
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        bestBlob = await encodeWithinBudget(canvas, outputMime, maxSizeBytes);
        if (bestBlob) break;
      } catch {
        // Retry on a smaller canvas if the browser cannot draw or encode this size.
      }

      if (canvas.width === 1 && canvas.height === 1) break;
      scale *= 0.75;
    }
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }

  if (!bestBlob) {
    throw new Error('Could not prepare this photo for upload. Try a JPEG, PNG, or WebP image.');
  }

  const extension = bestBlob.type === outputMime ? 'webp' : 'png';
  return new File([bestBlob], `${getBaseName(file.name)}.${extension}`, {
    type: bestBlob.type,
    lastModified: Date.now(),
  });
}
