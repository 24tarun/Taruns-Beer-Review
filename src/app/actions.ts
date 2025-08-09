
'use server';

import { revalidatePath } from 'next/cache';
import { db, storage } from '@/lib/firebase-admin';
import { ref, deleteObject } from 'firebase/storage';
import { Beer } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';

function verifyPassword(password: string) {
  const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;
  if (!adminPassword || password !== adminPassword) {
    throw new Error('Unauthorized');
  }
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
  password: string,
  beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number },
  imageArrayBuffer: ArrayBuffer
) {
  verifyPassword(password);
  
  const imageBuffer = Buffer.from(imageArrayBuffer);
  const imageName = `beers/${Date.now()}_${beerData.name.replace(/\s+/g, '_')}.webp`;
  
  const imageUrl = await uploadImage(imageBuffer, imageName);

  await db.collection('beers').add({
    ...beerData,
    imageUrl,
    createdAt: FieldValue.serverTimestamp(),
  });
  
  revalidatePath('/');
}

export async function updateBeerAction(
  password: string,
  updatedBeer: Beer,
  imageArrayBuffer?: ArrayBuffer
) {
    verifyPassword(password);

    let imageUrl = updatedBeer.imageUrl;
    const { id, ...beerData } = updatedBeer;

    if (imageArrayBuffer) {
        // Delete old image if it exists and a new one is uploaded
        if (updatedBeer.imageUrl) {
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


export async function removeBeerAction(password: string, beer: Beer) {
  verifyPassword(password);
  
  await db.collection('beers').doc(beer.id).delete();

  if (beer.imageUrl) {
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
