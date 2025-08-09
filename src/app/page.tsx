
'use client';

import { useState, useMemo, ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { BeerCard } from '@/components/BeerCard';
import Image from 'next/image';
import { useBeer } from '@/lib/BeerContext';

export default function Home() {
  const { beers } = useBeer();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBeers = useMemo(() => {
    if (!searchTerm.trim()) {
      return beers;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return beers.filter(
      (beer) =>
        beer.name.toLowerCase().includes(lowercasedFilter) ||
        beer.brewery.toLowerCase().includes(lowercasedFilter) ||
        beer.style.toLowerCase().includes(lowercasedFilter)
    );
  }, [searchTerm, beers]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="max-w-xl mx-auto mb-12">
        <Input
          type="search"
          placeholder="Search by name, brewery, or style..."
          value={searchTerm}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          className="w-full text-base p-6 rounded-full shadow-lg"
          aria-label="Search for beers"
        />
      </div>
      
      {/* Placeholder image based on the error message */}
      {/* This is assumed to be the LCP based on the error */}
      <div className="max-w-md mx-auto mb-12">
        <Image src="https://placehold.co/600x450.png" alt="Beer image placeholder" width={600} height={450} className="w-full h-auto object-cover" priority />
      </div>



      {filteredBeers.length > 0 ? (
        <div className="flex flex-col items-center gap-12 max-w-2xl mx-auto">
          {filteredBeers.map((beer) => (
            <BeerCard key={beer.id} beer={beer} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <p className="text-xl text-muted-foreground">No beers found. Try a different search!</p>
        </div>
      )}
    </div>
  );
}
