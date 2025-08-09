
'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Beer } from '@/lib/types';
import { beers as initialBeers } from '@/lib/data';
import { db, storage } from './firebase';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { 
  collection, 
  getDocs, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc,
  writeBatch
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Omit<Beer, 'id' | 'imageUrl'>, imageFile: File) => Promise<void>;
  updateBeer: (updatedBeer: Beer, imageFile?: File) => Promise<void>;
  removeBeer: (beerId: string) => Promise<void>;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);
const beersCollectionRef = collection(db, "beers");


async function uploadImage(file: File, beerName: string): Promise<string> {
    const storageRef = ref(storage, `beers/${Date.now()}_${beerName.replace(/\s+/g, '_')}`);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
}

export function BeerProvider({ children }: { children: ReactNode }) {
  const [beers, setBeers] = useState<Beer[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    const seedDatabase = async () => {
        const querySnapshot = await getDocs(beersCollectionRef);
        if (querySnapshot.empty) {
            console.log("Beers collection is empty. Seeding database...");
            const batch = writeBatch(db);
            initialBeers.forEach((beer) => {
                // We don't need to specify an ID, Firestore will generate one
                const { id, ...beerData } = beer;
                const newDocRef = doc(beersCollectionRef);
                batch.set(newDocRef, beerData);
            });
            await batch.commit();
            console.log("Database seeded successfully.");
        }
    };
    
    seedDatabase();

    const unsubscribe = onSnapshot(beersCollectionRef, (snapshot) => {
        const beersData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Beer));
        // Sort beers by date, newest first
        beersData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setBeers(beersData);
    });

    return () => unsubscribe();
  }, []);

  const addBeer = async (beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number }, imageFile: File) => {
    const imageUrl = await uploadImage(imageFile, beerData.name);
    await addDoc(beersCollectionRef, { ...beerData, imageUrl });
  };

  const updateBeer = async (updatedBeer: Beer, imageFile?: File) => {
    let imageUrl = updatedBeer.imageUrl;
    const beerDocRef = doc(db, 'beers', updatedBeer.id);

    if (imageFile) {
        // Delete old image if it exists and a new one is uploaded
        if (updatedBeer.imageUrl) {
            try {
                const oldImageRef = ref(storage, updatedBeer.imageUrl);
                await deleteObject(oldImageRef);
            } catch (error: any) {
                // It's okay if the old image doesn't exist, log other errors
                if (error.code !== 'storage/object-not-found') {
                    console.error("Could not delete old image:", error);
                }
            }
        }
        imageUrl = await uploadImage(imageFile, updatedBeer.name);
    }
    
    const { id, ...finalBeerData } = { ...updatedBeer, imageUrl };
    await updateDoc(beerDocRef, finalBeerData);
  };

  const removeBeer = async (beerId: string) => {
    try {
        const beerToRemove = beers.find(b => b.id === beerId);
        const beerDocRef = doc(db, 'beers', beerId);
        await deleteDoc(beerDocRef);

        // Delete the image from Firebase Storage
        if (beerToRemove && beerToRemove.imageUrl) {
            const imageRef = ref(storage, beerToRemove.imageUrl);
            await deleteObject(imageRef);
        }
        toast({
          title: 'Beer Deleted',
          description: `${beerToRemove?.name} has been removed from the collection.`,
        });
    } catch (error) {
        console.error("Error removing beer:", error);
        toast({
            variant: "destructive",
            title: "Deletion Failed",
            description: "Could not remove beer. Please try again.",
        });
    }
  };

  return (
    <BeerContext.Provider value={{ beers, setBeers, addBeer, updateBeer, removeBeer, isAdmin, setIsAdmin, searchTerm, setSearchTerm }}>
      {children}
    </BeerContext.Provider>
  );
}

export function useBeer() {
  const context = useContext(BeerContext);
  if (context === undefined) {
    throw new Error('useBeer must be used within a BeerProvider');
  }
  return context;
}
