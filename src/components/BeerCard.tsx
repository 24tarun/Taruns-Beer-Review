
'use client';

import Image from 'next/image';
import type { Beer } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Star, Calendar, Euro, Building2, MapPin } from 'lucide-react';
import { BeerActions } from './BeerActions';
import { useBeer } from '@/lib/BeerContext';

export function BeerCard({ beer }: { beer: Beer }) {
  const { isAdmin } = useBeer();
  const formattedDate = (() => {
    const d = new Date(beer.date);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  })();

  return (
    <Card className="overflow-hidden h-full transition-all duration-300 hover:shadow-xl border-2 border-amber-500/50 hover:border-amber-500 hover:shadow-amber-500/20 relative group flex flex-col w-full">
      {isAdmin && (
        <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <BeerActions beer={beer} />
        </div>
      )}
      
      <div className="relative">
        <div className="aspect-[4/3] w-full relative bg-background">
          <Image
            src={beer.imageUrl}
            alt={`Image of ${beer.name}`}
            fill
            className="object-contain"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        </div>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-t from-black/20 to-transparent pointer-events-none"></div>
      </div>
      
      <div className="flex flex-col justify-between p-4 md:p-6 flex-grow">
        <CardHeader className="p-0 pb-3">
          <CardTitle className="text-2xl md:text-3xl font-bold">{beer.name}</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm md:text-base pt-1">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <span>{beer.location}</span>
            </div>
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 pb-3 flex-grow">
          <p className="text-muted-foreground text-sm md:text-base line-clamp-3">{beer.description}</p>
        </CardContent>

        <CardFooter className="flex-wrap justify-between items-center bg-transparent p-0 mt-auto">
          <div className="flex items-center gap-3 text-xs md:text-sm text-muted-foreground mb-2 sm:mb-0">
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-1">
              <Euro className="w-4 h-4" />
              <span>{typeof beer.price === 'number' && !isNaN(beer.price) ? beer.price.toFixed(2) : '0.00'}</span>
            </div>
          </div>
          <div className="font-bold text-lg md:text-xl flex items-center gap-2 text-amber-500">
            <Star className="w-5 h-5 md:w-6 md:h-6 fill-amber-500" />
            <span>{typeof beer.rating === 'number' && !isNaN(beer.rating) ? beer.rating.toFixed(1) : 'N/A'}</span>
            <span className="text-xs md:text-sm font-normal text-muted-foreground">/ 10</span>
          </div>
        </CardFooter>
      </div>
    </Card>
  );
}
