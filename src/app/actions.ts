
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
  beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number },
  imageArrayBuffer?: ArrayBuffer
) {
  await verifySession();

  // Enforce rating bounds
  if (typeof beerData.rating !== 'number' || beerData.rating < 0 || beerData.rating > 10) {
    throw new Error('Rating must be a number between 0 and 10.');
  }
  
  let imageUrl: string;

  if (imageArrayBuffer) {
    try {
      const imageBuffer = Buffer.from(imageArrayBuffer);
      const imageName = `beers/${Date.now()}_${beerData.name.replace(/\s+/g, '_')}.webp`;
      console.log('Uploading image:', imageName, 'Size:', imageBuffer.length, 'bytes');
      imageUrl = await uploadImage(imageBuffer, imageName);
      console.log('Image uploaded successfully:', imageUrl);
    } catch (error) {
      console.error('Failed to upload image:', error);
      throw new Error(`Image upload failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  } else {
    imageUrl = 'https://placehold.co/600x450.png';
    console.log('No image provided, using placeholder');
  }

  await db.collection('beers').add({
    ...beerData,
    imageUrl,
    createdAt: FieldValue.serverTimestamp(),
  });
  
  console.log('Beer added successfully with image:', imageUrl);
  
  // Remove revalidatePath to prevent issues with subsequent submissions
  // The BeerContext will automatically update via Firestore listener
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
          const bucketRef = storage.bucket(bucket);
          // Extract the path from the signed URL more robustly
          let imagePath: string;
          try {
            const url = new URL(sanitizedBeer.imageUrl);
            // Remove the leading slash and get the path after the bucket
            imagePath = url.pathname.substring(1);
          } catch {
            // Fallback: try to extract from the URL string directly
            const match = sanitizedBeer.imageUrl.match(/\/o\/([^?]+)/);
            imagePath = match ? decodeURIComponent(match[1]) : '';
          }
          
          if (imagePath) {
            const file = bucketRef.file(imagePath);
            await file.delete().catch(error => {
              if (error.code !== 'storage/object-not-found') {
                console.error("Could not delete old image:", error);
              }
            });
          }
        }
      } catch (error: unknown) {
        console.error("Error deleting old image:", error);
        // Don't throw here, continue with the update
      }
    }
    
    const imageBuffer = Buffer.from(imageArrayBuffer);
    const imageName = `beers/${Date.now()}_${sanitizedBeer.name.replace(/\s+/g, '_')}.webp`;
    imageUrl = await uploadImage(imageBuffer, imageName);
  }
  
  await db.collection('beers').doc(id).update({ ...beerData, imageUrl });

  // Remove revalidatePath to prevent issues with subsequent submissions
  // The BeerContext will automatically update via Firestore listener
}

export async function removeBeerAction(beer: Beer) {
  await verifySession();
  
  // Sanitize the beer data to remove any Firestore timestamps
  const sanitizedBeer = sanitizeBeerData(beer);
  
  await db.collection('beers').doc(beer.id).delete();

  if (sanitizedBeer.imageUrl && !sanitizedBeer.imageUrl.includes('placehold.co')) {
    try {
      const bucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (bucket) {
        const bucketRef = storage.bucket(bucket);
        
        // Extract the path from the signed URL more robustly
        let imagePath: string;
        try {
          const url = new URL(sanitizedBeer.imageUrl);
          // Remove the leading slash and get the path after the bucket
          imagePath = url.pathname.substring(1);
        } catch {
          // Fallback: try to extract from the URL string directly
          const match = sanitizedBeer.imageUrl.match(/\/o\/([^?]+)/);
          imagePath = match ? decodeURIComponent(match[1]) : '';
        }
        
        if (imagePath) {
          await bucketRef.file(imagePath).delete();
        }
      }
    } catch (error: unknown) {
      console.error("Failed to delete image, it may not exist:", error);
    }
  }
  
  // Remove revalidatePath to prevent issues with subsequent submissions
  // The BeerContext will automatically update via Firestore listener
}
