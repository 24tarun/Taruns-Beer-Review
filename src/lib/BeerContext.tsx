
'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Beer } from '@/lib/types';
import { beers as initialBeers } from '@/lib/data';
import { db } from './firebase'; 
import { collection, onSnapshot, query, orderBy, getDocs, writeBatch, doc } from 'firebase/firestore';
import { addBeerAction, updateBeerAction, removeBeerAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Omit<Beer, 'id' | 'imageUrl'>, imageFile: File) => Promise<void>;
  updateBeer: (updatedBeer: Beer, imageFile?: File) => Promise<void>;
  removeBeer: (beer: Beer) => Promise<void>;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  adminPassword: string,
  setAdminPassword: (password: string) => void,
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  loading: boolean;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);
const beersCollectionRef = collection(db, "beers");

export function BeerProvider({ children }: { children: ReactNode }) {
  const [beers, setBeers] = useState<Beer[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const seedDatabase = async () => {
        const querySnapshot = await getDocs(beersCollectionRef);
        if (querySnapshot.empty) {
            console.log("Beers collection is empty. Seeding database...");
            const batch = writeBatch(db);
            initialBeers.forEach((beer) => {
                const { id, ...beerData } = beer;
                const newDocRef = doc(beersCollectionRef);
                batch.set(newDocRef, { ...beerData, createdAt: new Date() });
            });
            await batch.commit();
            console.log("Database seeded successfully.");
        }
    };
    
    seedDatabase().catch(console.error);

    const q = query(beersCollectionRef, orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const beersData = snapshot.docs.map(doc => {
            const data = doc.data();
            return { 
                ...data, 
                id: doc.id,
                date: data.date,
            } as Beer
        });
        setBeers(beersData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching beers:", error);
        toast({
            variant: "destructive",
            title: "Connection Error",
            description: "Could not connect to the database. Please check your security rules and internet connection.",
        });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addBeer = async (beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number }, imageFile: File) => {
    if (!isAdmin) throw new Error("Not authorized");
    const imageArrayBuffer = await imageFile.arrayBuffer();
    await addBeerAction(adminPassword, beerData, imageArrayBuffer);
  };

  const updateBeer = async (updatedBeer: Beer, imageFile?: File) => {
    if (!isAdmin) throw new Error("Not authorized");
    const imageArrayBuffer = imageFile ? await imageFile.arrayBuffer() : undefined;
    await updateBeerAction(adminPassword, updatedBeer, imageArrayBuffer);
  };

  const removeBeer = async (beer: Beer) => {
    if (!isAdmin) throw new Error("Not authorized");
    await removeBeerAction(adminPassword, beer);
  };

  return (
    <BeerContext.Provider value={{ beers, setBeers, addBeer, updateBeer, removeBeer, isAdmin, setIsAdmin, adminPassword, setAdminPassword, searchTerm, setSearchTerm, loading }}>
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
