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
  const outputMime = 'image/webp';
  const outputName = `${getBaseName(file.name)}.webp`;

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
  let quality = 0.9;

  for (let attempt = 0; attempt < 20; attempt += 1) {
    canvas.width = width;
    canvas.height = height;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);

    const blob = await canvasToBlob(canvas, outputMime, quality);
    if (blob.size <= maxSizeBytes) {
      return new File([blob], outputName, {
        type: outputMime,
        lastModified: Date.now(),
      });
    }

    if (quality > 0.4) {
      quality -= 0.1;
    } else {
      width = Math.max(400, Math.floor(width * 0.85));
      height = Math.max(400, Math.floor(height * 0.85));
      quality = 0.85;
    }
  }

  throw new Error(`Image is too large. Please choose one below ${maxSizeMB}MB.`);
}
