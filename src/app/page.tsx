
'use client';

import { useState, useMemo, ChangeEvent } from 'react';
import { Input } from '@/components/ui/input';
import { BeerCard } from '@/components/BeerCard';
import { beers as allBeers } from '@/lib/data';
import AdminMode from '@/components/AdminMode';

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [beers, setBeers] = useState(allBeers);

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
      <AdminMode isAdmin={isAdmin} setIsAdmin={setIsAdmin} beers={beers} setBeers={setBeers} />
      <div className="max-w-2xl mx-auto mb-12">
        <Input
          type="search"
          placeholder="Search by name, brewery, or style..."
          value={searchTerm}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
          className="w-full text-base p-6 rounded-full shadow-lg"
          aria-label="Search for beers"
        />
      </div>
      
      {filteredBeers.length > 0 ? (
        <div className="max-w-2xl mx-auto space-y-8">
          {filteredBeers.map((beer) => (
            <BeerCard key={beer.id} beer={beer} isAdmin={isAdmin} />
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
