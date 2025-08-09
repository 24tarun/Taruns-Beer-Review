import Image from 'next/image';
import type { Beer } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Calendar, DollarSign, Building2, Tag } from 'lucide-react';

export function BeerCard({ beer }: { beer: Beer }) {
  return (
    <Card className="flex flex-col overflow-hidden h-full transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
      <CardHeader>
        <div className="aspect-video relative mb-4">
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
        <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-muted-foreground" />
            <Badge variant="secondary">{beer.style}</Badge>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between items-center bg-muted/50 p-4 border-t">
        <div className="flex flex-col gap-2">
          <div className="font-bold text-lg flex items-center gap-2 text-amber-500">
            <Star className="w-6 h-6 text-primary fill-primary" />
            <span>{beer.rating.toFixed(1)} / 10</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Calendar className="w-4 h-4" />
            <span>{new Date(beer.date).toLocaleDateString()}</span>
          </div>
        </div>
        <div className="text-2xl font-extrabold text-primary-foreground flex items-center">
            <DollarSign className="w-6 h-6" />
            <span>{beer.price.toFixed(2)}</span>
        </div>
      </CardFooter>
    </Card>
  );
}
