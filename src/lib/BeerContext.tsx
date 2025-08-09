
'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import type { Beer } from '@/lib/types';
import { beers as initialBeers } from '@/lib/data';
import { storage } from './firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Omit<Beer, 'id' | 'imageUrl'>, imageFile: File) => Promise<void>;
  updateBeer: (updatedBeer: Beer, imageFile?: File) => Promise<void>;
  removeBeer: (beerId: string) => void;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);

async function uploadImage(file: File, beerName: string): Promise<string> {
    const storageRef = ref(storage, `beers/${Date.now()}_${beerName.replace(/\s+/g, '_')}`);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
}

export function BeerProvider({ children }: { children: ReactNode }) {
  const [beers, setBeers] = useState<Beer[]>(initialBeers);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const addBeer = async (beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number }, imageFile: File) => {
    const imageUrl = await uploadImage(imageFile, beerData.name);
    const newBeer: Beer = {
        ...beerData,
        id: new Date().toISOString(), // simple id
        imageUrl,
    };
    setBeers((prevBeers) => [newBeer, ...prevBeers]);
  };

  const updateBeer = async (updatedBeer: Beer, imageFile?: File) => {
    let imageUrl = updatedBeer.imageUrl;
    if (imageFile) {
        imageUrl = await uploadImage(imageFile, updatedBeer.name);
    }
    
    const finalBeer = { ...updatedBeer, imageUrl };

    setBeers((prevBeers) =>
      prevBeers.map((beer) => (beer.id === finalBeer.id ? finalBeer : beer))
    );
  };

  const removeBeer = (beerId: string) => {
    // Note: This does not delete the image from Firebase Storage.
    // A more robust solution would involve deleting the file from storage as well.
    setBeers((prevBeers) => prevBeers.filter((beer) => beer.id !== beerId));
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
