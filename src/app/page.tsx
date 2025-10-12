
'use client';

import { useMemo } from 'react';
import type { Beer } from '@/lib/types';
import { BeerCard } from '@/components/BeerCard';
import { useBeer } from '@/lib/BeerContext';

export default function Home() {
  const { beers, searchTerm, sortBy, loading } = useBeer();

  const filteredAndSortedBeers = useMemo(() => {
    // First filter by search term
    let filtered = beers;
    if (searchTerm.trim()) {
      const lowercasedFilter = searchTerm.toLowerCase();
      filtered = beers.filter(
        (beer) =>
          (beer.name || '').toLowerCase().includes(lowercasedFilter) ||
          (beer.location || '').toLowerCase().includes(lowercasedFilter)
      );
    }

    // Then sort the filtered results
    return filtered.sort((a, b) => {
      // Prioritize search relevance if a search term is active
      if (searchTerm.trim()) {
        const lowercasedFilter = searchTerm.toLowerCase();
        const aName = (a.name || '').toLowerCase();
        const bName = (b.name || '').toLowerCase();

        const aScore = aName.startsWith(lowercasedFilter) ? 2 : aName.includes(lowercasedFilter) ? 1 : 0;
        const bScore = bName.startsWith(lowercasedFilter) ? 2 : bName.includes(lowercasedFilter) ? 1 : 0;

        if (aScore !== bScore) {
          return bScore - aScore; // Higher score comes first
        }
      }

      // Fallback to user-selected sorting
      const { value, direction } = sortBy;
      let aValue: any = a[value as keyof Beer];
      let bValue: any = b[value as keyof Beer];

      // Handle special cases
      if (value === 'createdAt') {
        aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      } else if (value === 'date') {
        aValue = new Date(a.date).getTime();
        bValue = new Date(b.date).getTime();
      } else if (value === 'price' || value === 'rating') {
        aValue = Number(aValue) || 0;
        bValue = Number(bValue) || 0;
      } else {
        // For string values (name, brewery, location)
        aValue = String(aValue || '').toLowerCase();
        bValue = String(bValue || '').toLowerCase();
      }

      if (direction === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  }, [searchTerm, beers, sortBy]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {loading ? (
        <div className="text-center py-16">
          <p className="text-xl text-muted-foreground">Loading beers...</p>
        </div>
      ) : filteredAndSortedBeers.length > 0 ? (
        <div className="flex flex-col items-center gap-8 max-w-2xl mx-auto">
          {filteredAndSortedBeers.map((beer) => (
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
