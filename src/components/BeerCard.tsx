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
    <article className="relative border-b border-border py-6 sm:py-8">
      <div className="flex flex-col gap-4">
        {isAdmin && (
          <div className="absolute right-3 top-9 sm:top-11 z-30 opacity-100">
            <BeerActions beer={beer} />
          </div>
        )}

        <div className="w-full overflow-hidden rounded-md border border-border bg-secondary">
          <div className="relative aspect-video w-full">
            <Image
              src={beer.imageUrl}
              alt={`Image of ${beer.name}`}
              fill
              className="object-contain"
              sizes="(min-width: 1024px) calc(50vw - 48px), (min-width: 640px) calc(50vw - 40px), calc(100vw - 32px)"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-heading">{beer.name}</h2>
              <time dateTime={beer.date} className="mt-1 block font-mono text-sm text-muted-foreground">
                {formattedDate}
              </time>
            </div>
            <div className="shrink-0 rounded-sm bg-accent px-2.5 py-1">
              <span className="font-mono text-sm font-bold text-accent-foreground">
                {typeof beer.rating === 'number' && !isNaN(beer.rating) ? beer.rating.toFixed(1) : 'N/A'}/10
              </span>
            </div>
          </div>

          <p className="break-words leading-relaxed text-muted-foreground">{beer.description}</p>
        </div>
      </div>
    </article>
  );
}
