
'use client';

import Image from 'next/image';
import type { Beer } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Star, Calendar, DollarSign, Building2 } from 'lucide-react';
import { BeerActions } from './BeerActions';
import { useState } from 'react';

export function BeerCard({ beer }: { beer: Beer }) {
  // This state is local to the card and doesn't reflect the global admin state.
  // This is a placeholder for a more robust solution, like using context or a global state manager.
  const [isAdmin, setIsAdmin] = useState(false);

  return (
    <Card className="flex flex-col overflow-hidden h-full transition-all duration-300 hover:shadow-lg hover:-translate-y-1 relative">
      {isAdmin && (
        <div className="absolute top-2 right-2 z-10">
          <BeerActions beer={beer} />
        </div>
      )}
      <CardHeader>
        <div className="aspect-[4/3] relative mb-4">
          <Image
            src={beer.imageUrl}
            alt={`Image of ${beer.name}`}
            fill
            className="object-cover rounded-t-lg"
            data-ai-hint="beer glass"
          />
        </div>
        <CardTitle className="text-2xl font-bold font-headline">{beer.name}</CardTitle>
        <CardDescription className="flex items-center gap-2 text-base">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span>{beer.brewery}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <p className="text-muted-foreground">{beer.description}</p>
      </CardContent>
      <CardFooter className="flex justify-between items-center bg-muted/50 p-4 border-t">
        <div className="flex flex-col gap-2">
          <div className="font-bold text-lg flex items-center gap-2">
            <Star className="w-6 h-6 text-primary fill-primary" />
            <span>{beer.rating.toFixed(1)} / 10</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>{new Date(beer.date).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="text-2xl font-extrabold text-foreground flex items-center">
            <DollarSign className="w-6 h-6" />
            <span>{beer.price.toFixed(2)}</span>
        </div>
      </CardFooter>
    </Card>
  );
}
