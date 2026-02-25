'use client';

import Image from 'next/image';
import type { Beer } from '@/lib/types';
import { BeerActions } from './BeerActions';
import { useBeer } from '@/lib/BeerContext';

export function BeerCard({ beer }: { beer: Beer }) {
  const { isAdmin } = useBeer();

  const formattedDate = (() => {
    const d = new Date(beer.date);
    return d
      .toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
      .toUpperCase();
  })();

  return (
    <article className="relative border-b border-border p-4 transition-colors">
      <div className="flex flex-col gap-4">
        {isAdmin && (
          <div className="absolute right-6 top-6 z-20 opacity-0 transition-opacity duration-200 hover:opacity-100 focus-within:opacity-100">
            <BeerActions beer={beer} />
          </div>
        )}

        <div className="w-full overflow-hidden rounded-xl bg-secondary">
          <div className="relative aspect-video w-full">
            <Image
              src={beer.imageUrl}
              alt={`Image of ${beer.name}`}
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 600px"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-foreground">{beer.name}</h2>
              <p className="text-sm font-semibold text-primary">
                {formattedDate} • ${typeof beer.price === 'number' && !isNaN(beer.price) ? beer.price.toFixed(2) : '0.00'}
              </p>
            </div>
            <div className="rounded-full bg-primary/10 px-3 py-1">
              <span className="text-sm font-bold text-primary">
                {typeof beer.rating === 'number' && !isNaN(beer.rating) ? beer.rating.toFixed(1) : 'N/A'}/10
              </span>
            </div>
          </div>

          <p className="leading-relaxed text-muted-foreground">{beer.description}</p>
        </div>
      </div>
    </article>
  );
}
