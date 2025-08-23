
'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/firebase-admin';
import { Beer } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';

async function verifySession() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  if (!session.isAdmin) {
    throw new Error('Unauthorized');
  }
}

export async function login(formData: FormData) {
  const password = formData.get('password');
  const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;
  
  if (adminPassword && password === adminPassword) {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    session.isAdmin = true;
    await session.save();
    return { success: true };
  }
  
  return { success: false, error: 'Incorrect password' };
}

export async function logout() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  session.destroy();
  return { success: true };
}

// Helper function to sanitize Firestore data for Server Actions
function sanitizeBeerData(beer: unknown): Omit<Beer, 'id'> {
  const { id: _id, createdAt: _createdAt, ...sanitizedData } = beer as Record<string, unknown>;
  void _id; // explicitly mark as used to satisfy lint
  void _createdAt;

  // Convert any Firestore timestamps to ISO strings
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(sanitizedData)) {
    if (
      value &&
      typeof value === 'object' &&
      'seconds' in (value as Record<string, unknown>) &&
      'nanoseconds' in (value as Record<string, unknown>)
    ) {
      // This is a Firestore timestamp, convert to ISO string
      const timestamp = value as { seconds: number; nanoseconds: number };
      sanitized[key] = new Date(timestamp.seconds * 1000).toISOString();
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized as Omit<Beer, 'id'>;
}

async function getDownloadURL(path: string): Promise<string> {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) {
    throw new Error("Storage bucket not configured");
  }
  const { Storage } = await import('@google-cloud/storage');
  const storage = new Storage();
  const file = storage.bucket(bucket).file(path);
  const [url] = await file.getSignedUrl({
    action: 'read',
    expires: '01-01-2500', 
  });
  return url;
}

async function uploadImage(imageBuffer: Buffer, fileName: string): Promise<string> {
  const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!bucket) {
    throw new Error('Storage bucket not configured');
  }
  const { Storage } = await import('@google-cloud/storage');
  const storage = new Storage();
  const file = storage.bucket(bucket).file(fileName);
  
  await file.save(imageBuffer, {
    metadata: {
      contentType: 'image/webp',
    },
  });
  
  return getDownloadURL(fileName);
}

export async function addBeerAction(
  beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number },
  imageArrayBuffer?: ArrayBuffer
) {
  await verifySession();
  
  let imageUrl: string;

  if (imageArrayBuffer) {
    const imageBuffer = Buffer.from(imageArrayBuffer);
    const imageName = `beers/${Date.now()}_${beerData.name.replace(/\s+/g, '_')}.webp`;
    imageUrl = await uploadImage(imageBuffer, imageName);
  } else {
    imageUrl = 'https://placehold.co/600x450.png';
  }

  await db.collection('beers').add({
    ...beerData,
    imageUrl,
    createdAt: FieldValue.serverTimestamp(),
  });
  
  revalidatePath('/');
}

export async function updateBeerAction(
  updatedBeer: Beer,
  imageArrayBuffer?: ArrayBuffer
) {
  await verifySession();

  // Sanitize the beer data to remove any Firestore timestamps
  const sanitizedBeer = sanitizeBeerData(updatedBeer);
  let imageUrl = sanitizedBeer.imageUrl;
  const { id } = updatedBeer;
  const beerData = sanitizedBeer;

  if (imageArrayBuffer) {
    // Delete old image if it exists and a new one is uploaded
    if (sanitizedBeer.imageUrl && !sanitizedBeer.imageUrl.includes('placehold.co')) {
      try {
        const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
        if (bucket) {
          const { Storage } = await import('@google-cloud/storage');
          const storage = new Storage();
          const imagePath = new URL(sanitizedBeer.imageUrl).pathname.split('/').pop()!;
          const file = storage.bucket(bucket).file(imagePath);
          await file.delete().catch(error => {
            if (error.code !== 'storage/object-not-found') {
              console.error("Could not delete old image:", error);
            }
          });
        }
      } catch (error: unknown) {
        console.error("Error deleting old image:", error);
      }
    }
    
    const imageBuffer = Buffer.from(imageArrayBuffer);
    const imageName = `beers/${Date.now()}_${sanitizedBeer.name.replace(/\s+/g, '_')}.webp`;
    imageUrl = await uploadImage(imageBuffer, imageName);
  }
  
  await db.collection('beers').doc(id).update({ ...beerData, imageUrl });

  revalidatePath('/');
  revalidatePath(`/beer/${id}`);
}

export async function removeBeerAction(beer: Beer) {
  await verifySession();
  
  // Sanitize the beer data to remove any Firestore timestamps
  const sanitizedBeer = sanitizeBeerData(beer);
  
  await db.collection('beers').doc(beer.id).delete();

  if (sanitizedBeer.imageUrl && !sanitizedBeer.imageUrl.includes('placehold.co')) {
    try {
      const imagePath = new URL(sanitizedBeer.imageUrl).pathname.substring(1).split('/').slice(2).join('/');
      const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (bucket) {
        const { Storage } = await import('@google-cloud/storage');
        const storage = new Storage();
        await storage.bucket(bucket).file(imagePath).delete();
      }
    } catch (error: unknown) {
      console.error("Failed to delete image, it may not exist:", error);
    }
  }
  
  revalidatePath('/');
}
