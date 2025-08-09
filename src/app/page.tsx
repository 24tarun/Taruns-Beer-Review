
'use client';

import { useMemo } from 'react';
import { BeerCard } from '@/components/BeerCard';
import { useBeer } from '@/lib/BeerContext';

export default function Home() {
  const { beers, searchTerm } = useBeer();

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
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {filteredBeers.length > 0 ? (
        <div className="flex flex-col items-center gap-8 max-w-2xl mx-auto">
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
