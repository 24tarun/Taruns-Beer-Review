
'use server';

import { revalidatePath } from 'next/cache';
import { db, storage } from '@/lib/firebase-admin';
import { Beer } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';

async function verifySession() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  
  // Check if session exists and is admin
  if (!session.isAdmin) {
    throw new Error('Unauthorized');
  }
}

export async function login(formData: FormData) {
  const password = formData.get('password');
  const adminPassword = process.env.ADMIN_PASSWORD;
  
  if (adminPassword && password === adminPassword) {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

    session.isAdmin = true;
    
    await session.save();
    revalidatePath('/');
    return { success: true };
  }
  
  return { success: false, error: 'Incorrect password' };
}

export async function logout() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);

  session.isAdmin = false;
  session.destroy();
  revalidatePath('/');

  return { success: true };
}

// Helper function to sanitize Firestore data for Server Actions
function sanitizeBeerData(beer: any): Omit<Beer, 'id'> {
  const { id, createdAt, ...sanitizedData } = beer;
  
  // Convert any Firestore timestamps to ISO strings
  const sanitized: any = {};
  for (const [key, value] of Object.entries(sanitizedData)) {
    if (value && typeof value === 'object' && 'seconds' in value && 'nanoseconds' in value) {
      // This is a Firestore timestamp, convert to ISO string
      const timestamp = value as { seconds: number; nanoseconds: number };
      sanitized[key] = new Date(timestamp.seconds * 1000).toISOString();
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

async function getDownloadURL(path: string): Promise<string> {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) {
    throw new Error("Storage bucket not configured. Please check NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET environment variable.");
  }
  
  // Check if Firebase Admin is properly initialized
  if (!storage) {
    throw new Error('Firebase Admin Storage not initialized. Please check your Firebase configuration.');
  }
  
  try {
    // Use Firebase Admin Storage to get a signed URL
    const bucketRef = storage.bucket(bucket);
    const file = bucketRef.file(path);
    
    const [url] = await file.getSignedUrl({
      action: 'read',
      expires: '01-01-2500', 
    });
    return url;
  } catch (error) {
    console.error('Error getting download URL:', error);
    throw new Error(`Failed to get download URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

async function uploadImage(imageBuffer: Buffer, fileName: string, contentType: string): Promise<string> {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) {
    throw new Error('Storage bucket not configured. Please check NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET environment variable.');
  }
  
  // Check if Firebase Admin is properly initialized
  if (!storage) {
    throw new Error('Firebase Admin Storage not initialized. Please check your Firebase configuration.');
  }
  
  try {
    // Use Firebase Admin Storage
    const bucketRef = storage.bucket(bucket);
    const file = bucketRef.file(fileName);
    
    await file.save(imageBuffer, {
      metadata: {
        contentType,
      },
    });
    
    return getDownloadURL(fileName);
  } catch (error) {
    console.error('Error uploading image:', error);
    throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

function getFileExtension(fileName: string, mimeType: string): string {
  const normalizedMime = mimeType.toLowerCase();
  const mimeExtensionMap: Record<string, string> = {
    'image/webp': 'webp',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heif',
  };

  const mapped = mimeExtensionMap[normalizedMime];
  if (mapped) {
    return mapped;
  }

  const rawExt = fileName.split('.').pop()?.toLowerCase() || '';
  const safeExt = rawExt.replace(/[^a-z0-9]/g, '');
  return safeExt || 'bin';
}

function parseJsonFormField<T>(formData: FormData, fieldName: string): T {
  const raw = formData.get(fieldName);
  if (typeof raw !== 'string') {
    throw new Error(`Missing or invalid ${fieldName}.`);
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Invalid JSON in ${fieldName}.`);
  }
}

function getUploadedImage(formData: FormData): File | null {
  const imageValue = formData.get('image');
  if (!imageValue) {
    return null;
  }
  if (typeof imageValue === 'string') {
    throw new Error('Invalid image payload.');
  }
  if (imageValue.size === 0) {
    return null;
  }
  return imageValue;
}

export async function addBeerAction(
  formData: FormData
) {
  await verifySession();
  const parsedBeerData = parseJsonFormField<Omit<Beer, 'id' | 'imageUrl' | 'imagePath' | 'rating' | 'price'> & { rating: number; price?: number }>(
    formData,
    'beerData'
  );
  const { rating, price, ...restBeerData } = parsedBeerData;
  const parsedRating = Number(rating);
  const parsedPrice = Number(price);

  const beerData = {
    ...restBeerData,
    rating: parsedRating,
    ...(Number.isFinite(parsedPrice) ? { price: parsedPrice } : {}),
  };

  // Enforce rating bounds
  if (typeof beerData.rating !== 'number' || beerData.rating < 0 || beerData.rating > 10) {
    throw new Error('Rating must be a number between 0 and 10.');
  }

  let imageUrl: string;
  let imagePath: string | null = null;
  const imageFile = getUploadedImage(formData);

  if (imageFile) {
    try {
      const imageArrayBuffer = await imageFile.arrayBuffer();
      const imageBuffer = Buffer.from(imageArrayBuffer);
      const contentType = imageFile.type || 'application/octet-stream';
      const extension = getFileExtension(imageFile.name, contentType);
      imagePath = `beers/${Date.now()}_${beerData.name.replace(/\s+/g, '_')}.${extension}`;
      imageUrl = await uploadImage(imageBuffer, imagePath, contentType);
    } catch (error) {
      throw new Error(`Image upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  } else {
    imageUrl = 'https://placehold.co/600x450.png';
    imagePath = null;
  }

  // Create beer object without undefined values
  const beerToAdd: any = {
    ...beerData,
    imageUrl,
    createdAt: FieldValue.serverTimestamp(),
  };
  
  // Only add imagePath if it's not null
  if (imagePath !== null) {
    beerToAdd.imagePath = imagePath;
  }
  await db.collection('beers').add(beerToAdd);
}

export async function updateBeerAction(
  formData: FormData
) {
  await verifySession();
  const parsedUpdatedBeer = parseJsonFormField<Beer>(formData, 'updatedBeer');
  const parsedPrice = Number(parsedUpdatedBeer.price);
  const updatedBeer = {
    ...parsedUpdatedBeer,
    rating: Number(parsedUpdatedBeer.rating),
    ...(Number.isFinite(parsedPrice) ? { price: parsedPrice } : {}),
  };
  const imageFile = getUploadedImage(formData);

  // Enforce rating bounds
  if (typeof updatedBeer.rating !== 'number' || updatedBeer.rating < 0 || updatedBeer.rating > 10) {
    throw new Error('Rating must be a number between 0 and 10.');
  }

  const sanitizedBeer = sanitizeBeerData(updatedBeer) as Beer;
  let imageUrl = sanitizedBeer.imageUrl;
  let imagePath: string | null = sanitizedBeer.imagePath || null;
  const { id } = updatedBeer;
  const beerData = sanitizedBeer;

  if (imageFile) {
    // Delete old image if it exists and a new one is uploaded
    if (sanitizedBeer.imagePath) {
      try {
        const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
        if (bucket) {
          const bucketRef = storage.bucket(bucket);
          await bucketRef.file(sanitizedBeer.imagePath).delete().catch(error => {
            if (error.code !== 'storage/object-not-found') {
              console.error('Could not delete old image:', error);
            }
          });
        }
      } catch (error: unknown) {
        console.error('Error deleting old image:', error);
      }
    }
    const imageArrayBuffer = await imageFile.arrayBuffer();
    const imageBuffer = Buffer.from(imageArrayBuffer);
    const contentType = imageFile.type || 'application/octet-stream';
    const extension = getFileExtension(imageFile.name, contentType);
    imagePath = `beers/${Date.now()}_${sanitizedBeer.name.replace(/\s+/g, '_')}.${extension}`;
    imageUrl = await uploadImage(imageBuffer, imagePath, contentType);
  }

  // Create update object without undefined values
  const updateData: any = { ...beerData, imageUrl };
  
  // Only add imagePath if it's not null
  if (imagePath !== null) {
    updateData.imagePath = imagePath;
  }

  await db.collection('beers').doc(id).update(updateData);
}

export async function removeBeerAction(beer: Beer) {
  await verifySession();

  const sanitizedBeer = sanitizeBeerData(beer) as Beer;

  await db.collection('beers').doc(beer.id).delete();

  if (sanitizedBeer.imagePath) {
    try {
      const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (bucket) {
        const bucketRef = storage.bucket(bucket);
        await bucketRef.file(sanitizedBeer.imagePath).delete();
      }
    } catch (error: unknown) {
      console.error('Failed to delete image, it may not exist:', error);
    }
  }
}
