'use client';

import { useState, useMemo, ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { BeerCard } from '@/components/BeerCard';
import { beers as allBeers } from '@/lib/data';

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBeers = useMemo(() => {
    if (!searchTerm.trim()) {
      return allBeers;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return allBeers.filter(
      (beer) =>
        beer.name.toLowerCase().includes(lowercasedFilter) ||
        beer.brewery.toLowerCase().includes(lowercasedFilter) ||
        beer.style.toLowerCase().includes(lowercasedFilter)
    );
  }, [searchTerm]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="space-y-4 text-center mb-12">
        <h1 className="text-4xl md:text-5xl font-bold font-headline text-primary-foreground drop-shadow-sm">
          Discover Your Next Favorite Beer
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
          Explore our curated collection of exquisite craft beers from around the world.
        </p>
      </div>

      <div className="max-w-2xl mx-auto mb-12">
        <Input
          type="search"
          placeholder="Search by name, brewery, or style..."
          value={searchTerm}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          className="w-full text-base p-6 rounded-full shadow-lg border-2 border-border focus:border-primary transition-colors"
          aria-label="Search for beers"
        />
      </div>
      
      {filteredBeers.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredBeers.map((beer, index) => (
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
