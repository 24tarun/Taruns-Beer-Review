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

// Normalize uploaded images to webp and enforce max size.
export async function processImageForUpload(file: File, maxSizeMB: number = 4): Promise<File> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file.');
  }

  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  // Keep a little below the server-side limit so multipart encoding overhead
  // cannot turn an otherwise valid image into an oversized request.
  const targetSizeBytes = Math.max(1, maxSizeBytes - 128 * 1024);
  const outputMime = 'image/webp';
  const outputName = `${getBaseName(file.name)}.webp`;

  // Preserve files that already fit. HEIC/HEIF is the exception because it
  // needs conversion for reliable display in browsers.
  if (file.size <= maxSizeBytes && !isHeicLike(file)) {
    return file;
  }

  let sourceFile = file;
  let image: HTMLImageElement;
  try {
    image = await loadImageFile(sourceFile);
  } catch {
    // If this is HEIC/HEIF, try browser-side conversion to JPEG first.
    if (isHeicLike(sourceFile)) {
      const convertedFile = await convertHeicToJpeg(sourceFile);
      if (convertedFile) {
        sourceFile = convertedFile;
        image = await loadImageFile(sourceFile);
      } else if (sourceFile.size <= maxSizeBytes) {
        // Last resort: keep original bytes if we could not convert.
        return sourceFile;
      } else {
        throw new Error(`Could not convert this HEIC image below ${maxSizeMB}MB.`);
      }
    } else if (sourceFile.size <= maxSizeBytes) {
      // Unknown format but size is acceptable: allow upload as-is.
      return sourceFile;
    } else {
      throw new Error(`This format could not be converted below ${maxSizeMB}MB.`);
    }
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not prepare image for upload.');
  }

  let width = image.naturalWidth || image.width;
  let height = image.naturalHeight || image.height;
  // Quality-only compression: keep the original dimensions and full frame.
  // Find the highest WebP quality that fits under the upload target.
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);

  let low = 0.01;
  let high = 0.95;
  let bestBlob: Blob | null = null;

  for (let attempt = 0; attempt < 12; attempt += 1) {
    const quality = attempt === 0 ? high : (low + high) / 2;
    const blob = await canvasToBlob(canvas, outputMime, quality);

    if (blob.size <= targetSizeBytes) {
      bestBlob = blob;
      low = quality;
    } else {
      high = quality;
    }
  }

  // If even minimum quality exceeds the target, still accept the compressed
  // image without cropping or changing its dimensions.
  const resultBlob = bestBlob ?? await canvasToBlob(canvas, outputMime, 0.01);
  return new File([resultBlob], outputName, {
    type: outputMime,
    lastModified: Date.now(),
  });
}
