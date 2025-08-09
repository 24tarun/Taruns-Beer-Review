
'use client';

import { createContext, useContext, useState, ReactNode } from 'react';
import type { Beer } from '@/lib/types';
import { beers as initialBeers } from '@/lib/data';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Beer) => void;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);

export function BeerProvider({ children }: { children: ReactNode }) {
  const [beers, setBeers] = useState<Beer[]>(initialBeers);

  const addBeer = (beer: Beer) => {
    setBeers((prevBeers) => [beer, ...prevBeers]);
  };

  return (
    <BeerContext.Provider value={{ beers, setBeers, addBeer }}>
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
