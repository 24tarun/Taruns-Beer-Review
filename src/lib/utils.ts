import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Image compression utility
export async function compressImage(file: File, maxSizeMB: number = 4): Promise<File> {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  // If file is already small enough, return as is
  if (file.size <= maxSizeBytes) {
    return file;
  }
  
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      reject(new Error('Could not get canvas context'));
      return;
    }
    
    const img = new Image();
    
    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };
    
    img.onload = () => {
      let { width, height } = img;
      let quality = 0.92; // Start with high quality
      
      const reduceSize = () => {
        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            if (blob.size <= maxSizeBytes || quality <= 0.1) {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            } else {
              // Reduce quality and try again
              quality -= 0.05;
              if (quality < 0.1) {
                // If quality is too low, reduce dimensions
                width = Math.floor(width * 0.9);
                height = Math.floor(height * 0.9);
                quality = 0.92;
              }
              reduceSize();
            }
          } else {
            reject(new Error('Failed to compress image'));
          }
        }, file.type, quality);
      };
      
      reduceSize();
    };
    
    img.src = URL.createObjectURL(file);
  });
}
