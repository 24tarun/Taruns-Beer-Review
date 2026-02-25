'use client';

import { ArrowUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useBeer } from '@/lib/BeerContext';

type SortOption = {
  label: string;
  value: string;
  direction: 'asc' | 'desc';
};

const sortOptions: SortOption[] = [
  { label: 'Date Added (Newest)', value: 'createdAt', direction: 'desc' },
  { label: 'Date Added (Oldest)', value: 'createdAt', direction: 'asc' },
  { label: 'Price (Low to High)', value: 'price', direction: 'asc' },
  { label: 'Price (High to Low)', value: 'price', direction: 'desc' },
  { label: 'Location (A-Z)', value: 'location', direction: 'asc' },
  { label: 'Name (A-Z)', value: 'name', direction: 'asc' },
  { label: 'Date Tasted (Newest)', value: 'date', direction: 'desc' },
  { label: 'Date Tasted (Oldest)', value: 'date', direction: 'asc' },
  { label: 'Rating (High to Low)', value: 'rating', direction: 'desc' },
  { label: 'Rating (Low to High)', value: 'rating', direction: 'asc' },
];

export function Sort() {
  const { sortBy, setSortBy } = useBeer();
  
  const currentSortOption = sortOptions.find(
    option => option.value === sortBy.value && option.direction === sortBy.direction
  ) || sortOptions[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9 !border-transparent !bg-transparent rounded-full !text-muted-foreground hover:!bg-secondary hover:!text-foreground">
          <ArrowUpDown className="h-4 w-4" />
          <span className="sr-only">Sort beers</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 border-border/80 bg-card">
        {sortOptions.map((option) => (
          <DropdownMenuItem
            key={`${option.value}-${option.direction}`}
            onClick={() => setSortBy({ value: option.value, direction: option.direction })}
            className={currentSortOption === option ? 'bg-accent/60 text-accent-foreground' : 'text-muted-foreground'}
          >
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

