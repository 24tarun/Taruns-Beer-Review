
'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import type { Beer } from '@/lib/types';
import { beers as initialBeers } from '@/lib/data';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Beer) => void;
  updateBeer: (updatedBeer: Beer) => void;
  removeBeer: (beerId: string) => void;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);

export function BeerProvider({ children }: { children: ReactNode }) {
  const [beers, setBeers] = useState<Beer[]>(initialBeers);
  const [isAdmin, setIsAdmin] = useState(false);

  const addBeer = (beer: Beer) => {
    setBeers((prevBeers) => [beer, ...prevBeers]);
  };

  const updateBeer = (updatedBeer: Beer) => {
    setBeers((prevBeers) =>
      prevBeers.map((beer) => (beer.id === updatedBeer.id ? updatedBeer : beer))
    );
  };

  const removeBeer = (beerId: string) => {
    setBeers((prevBeers) => prevBeers.filter((beer) => beer.id !== beerId));
  };

  return (
    <BeerContext.Provider value={{ beers, setBeers, addBeer, updateBeer, removeBeer, isAdmin, setIsAdmin }}>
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
