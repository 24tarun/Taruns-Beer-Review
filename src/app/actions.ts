
'use server';

import { revalidatePath } from 'next/cache';
import { db, storage } from '@/lib/firebase-admin';
import { Beer } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { acquireGlobalSession, isActiveGlobalSession, releaseGlobalSession } from '@/lib/sessionLock';

async function verifySession() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  
  // Check if session exists and is admin
  if (!session.isAdmin) {
    throw new Error('Unauthorized');
  }

  // Verify this session is the active global session via Firestore lock
  const ttlMs = 10 * 60 * 1000;
  if (!session.sessionId || !(await isActiveGlobalSession(session.sessionId, ttlMs))) {
    // This session is not the active one, destroy it
    session.destroy();
    throw new Error('Session conflict - another session is active');
  }
}

export async function login(formData: FormData) {
  const password = formData.get('password');
  const adminPassword = process.env.ADMIN_PASSWORD;
  
  if (adminPassword && password === adminPassword) {
    const cookieStore = await cookies();
    const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
    
    // Generate unique session ID
    const sessionId = randomUUID();
    const ttlMs = 10 * 60 * 1000;
    
    // Try to acquire Firestore global session lock
    const sessionAcquired = await acquireGlobalSession(sessionId, ttlMs);
    
    if (!sessionAcquired) {
      // Another session is already active
      return { 
        success: false, 
        error: 'Another admin session is already active. Please wait for it to expire or contact the administrator.' 
      };
    }
    
    // Set session with timestamps and session ID
    session.isAdmin = true;
    session.createdAt = Date.now();
    session.lastActivity = Date.now();
    session.sessionId = sessionId;
    
    await session.save();
    
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Admin login successful - Session ID: ${sessionId}`);
    }
    return { success: true, sessionId };
  }
  
  return { success: false, error: 'Incorrect password' };
}

export async function logout() {
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  
  // Release Firestore global session lock if this was the active session
  if (session.sessionId) {
    try { await releaseGlobalSession(session.sessionId); } catch {}
  }
  
  // Clear all session data
  session.isAdmin = false;
  session.createdAt = undefined;
  session.lastActivity = undefined;
  session.sessionId = undefined;
  
  // Destroy the session completely
  session.destroy();
  
  // Also call the clear session API to ensure complete cleanup
  try {
    await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/clear-session`, {
      method: 'POST',
      cache: 'no-store'
    });
  } catch (error) {
    console.error('Error calling clear session API:', error);
  }
  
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

async function uploadImage(imageBuffer: Buffer, fileName: string): Promise<string> {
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
        contentType: 'image/webp',
      },
    });
    
    return getDownloadURL(fileName);
  } catch (error) {
    console.error('Error uploading image:', error);
    throw new Error(`Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function addBeerAction(
  beerData: Omit<Beer, 'id' | 'imageUrl' | 'imagePath' | 'rating' | 'price'> & { rating: number; price: number },
  imageArrayBuffer?: ArrayBuffer
) {
  await verifySession();

  // Enforce rating bounds
  if (typeof beerData.rating !== 'number' || beerData.rating < 0 || beerData.rating > 10) {
    throw new Error('Rating must be a number between 0 and 10.');
  }

  let imageUrl: string;
  let imagePath: string | null = null;

  if (imageArrayBuffer) {
    try {
      const imageBuffer = Buffer.from(imageArrayBuffer);
      imagePath = `beers/${Date.now()}_${beerData.name.replace(/\s+/g, '_')}.webp`;
      imageUrl = await uploadImage(imageBuffer, imagePath);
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
  updatedBeer: Beer,
  imageArrayBuffer?: ArrayBuffer
) {
  await verifySession();

  // Enforce rating bounds
  if (typeof updatedBeer.rating !== 'number' || updatedBeer.rating < 0 || updatedBeer.rating > 10) {
    throw new Error('Rating must be a number between 0 and 10.');
  }

  const sanitizedBeer = sanitizeBeerData(updatedBeer) as Beer;
  let imageUrl = sanitizedBeer.imageUrl;
  let imagePath: string | null = sanitizedBeer.imagePath || null;
  const { id } = updatedBeer;
  const beerData = sanitizedBeer;

  if (imageArrayBuffer) {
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
    const imageBuffer = Buffer.from(imageArrayBuffer);
    imagePath = `beers/${Date.now()}_${sanitizedBeer.name.replace(/\s+/g, '_')}.webp`;
    imageUrl = await uploadImage(imageBuffer, imagePath);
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
