'use client';

import { useMemo } from 'react';
import type { Beer } from '@/lib/types';
import { BeerCard } from '@/components/BeerCard';
import { useBeer } from '@/lib/BeerContext';

export default function Home() {
  const { beers, searchTerm, sortBy, loading } = useBeer();

  const filteredAndSortedBeers = useMemo(() => {
    let filtered = beers;
    if (searchTerm.trim()) {
      const lowercasedFilter = searchTerm.toLowerCase();
      filtered = beers.filter(
        (beer) =>
          (beer.name || '').toLowerCase().includes(lowercasedFilter) ||
          (beer.location || '').toLowerCase().includes(lowercasedFilter)
      );
    }

    return filtered.sort((a, b) => {
      if (searchTerm.trim()) {
        const lowercasedFilter = searchTerm.toLowerCase();
        const aName = (a.name || '').toLowerCase();
        const bName = (b.name || '').toLowerCase();

        const aScore = aName.startsWith(lowercasedFilter) ? 2 : aName.includes(lowercasedFilter) ? 1 : 0;
        const bScore = bName.startsWith(lowercasedFilter) ? 2 : bName.includes(lowercasedFilter) ? 1 : 0;

        if (aScore !== bScore) {
          return bScore - aScore;
        }
      }

      const { value, direction } = sortBy;
      let aValue: any = a[value as keyof Beer];
      let bValue: any = b[value as keyof Beer];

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
        aValue = String(aValue || '').toLowerCase();
        bValue = String(bValue || '').toLowerCase();
      }

      if (direction === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      }

      return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
    });
  }, [searchTerm, beers, sortBy]);

  return (
    <section aria-label="Beer reviews" className="review-shell">
      {loading ? (
        <div className="py-16 text-center">
          <p className="text-base text-muted-foreground sm:text-lg">Loading beers...</p>
        </div>
      ) : filteredAndSortedBeers.length > 0 ? (
        <div>
          <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2 sm:gap-x-8">
            {filteredAndSortedBeers.map((beer) => (
              <BeerCard key={beer.id} beer={beer} />
            ))}
          </div>
          <div className="flex h-20 items-center justify-center">
            <p className="text-sm font-medium italic text-muted-foreground">End of Feed</p>
          </div>
        </div>
      ) : (
        <div className="py-16 text-center">
          <p className="text-base text-muted-foreground sm:text-lg">No beers found. Try a different search.</p>
        </div>
      )}
    </section>
  );
}
