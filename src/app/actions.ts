
'use server';

import { revalidatePath } from 'next/cache';
import { db, storage } from '@/lib/firebase-admin';
import { ref, deleteObject } from 'firebase/storage';
import { Beer } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

async function verifySession() {
    const session = await getIronSession<SessionData>(cookies(), sessionOptions);
    if (!session.isAdmin) {
        throw new Error('Unauthorized');
    }
}

export async function login(formData: FormData) {
  const password = formData.get('password');
  const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;
  
  if (adminPassword && password === adminPassword) {
    const session = await getIronSession<SessionData>(cookies(), sessionOptions);
    session.isAdmin = true;
    await session.save();
    return { success: true };
  }
  
  return { success: false, error: 'Incorrect password' };
}

export async function logout() {
  const session = await getIronSession<SessionData>(cookies(), sessionOptions);
  session.destroy();
  redirect('/');
}


async function getDownloadURL(path: string): Promise<string> {
    const bucket = db.app.options.storageBucket;
    if (!bucket) {
        throw new Error("Storage bucket not configured");
    }
    const file = (await import('@google-cloud/storage')).getStorage().bucket(bucket).file(path);
    const [url] = await file.getSignedUrl({
        action: 'read',
        expires: '01-01-2500', 
    });
    return url;
}

async function uploadImage(imageBuffer: Buffer, fileName: string): Promise<string> {
  const bucket = db.app.options.storageBucket;
  if (!bucket) {
    throw new Error('Storage bucket not configured');
  }
  const file = (await import('@google-cloud/storage')).getStorage().bucket(bucket).file(fileName);
  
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

    let imageUrl = updatedBeer.imageUrl;
    const { id, ...beerData } = updatedBeer;

    if (imageArrayBuffer) {
        // Delete old image if it exists and a new one is uploaded
        if (updatedBeer.imageUrl && !updatedBeer.imageUrl.includes('placehold.co')) {
            try {
                const oldImageRef = ref({
                    bucket: db.app.options.storageBucket!,
                    name: new URL(updatedBeer.imageUrl).pathname.split('/').pop()!
                });
                await deleteObject(oldImageRef).catch(error => {
                     if (error.code !== 'storage/object-not-found') {
                        console.error("Could not delete old image:", error);
                     }
                });
            } catch (error: any) {
                console.error("Error deleting old image:", error);
            }
        }
        
        const imageBuffer = Buffer.from(imageArrayBuffer);
        const imageName = `beers/${Date.now()}_${updatedBeer.name.replace(/\s+/g, '_')}.webp`;
        imageUrl = await uploadImage(imageBuffer, imageName);
    }
    
    await db.collection('beers').doc(id).update({ ...beerData, imageUrl });

    revalidatePath('/');
    revalidatePath(`/beer/${id}`);
}


export async function removeBeerAction(beer: Beer) {
  await verifySession();
  
  await db.collection('beers').doc(beer.id).delete();

  if (beer.imageUrl && !beer.imageUrl.includes('placehold.co')) {
    try {
        const imagePath = new URL(beer.imageUrl).pathname.substring(1).split('/').slice(2).join('/');
        const bucket = db.app.options.storageBucket;
         if (!bucket) {
            throw new Error("Storage bucket not configured");
        }
        await (await import('@google-cloud/storage')).getStorage().bucket(bucket).file(imagePath).delete();
    } catch (error) {
      console.error("Failed to delete image, it may not exist:", error);
    }
  }
  
  revalidatePath('/');
}
