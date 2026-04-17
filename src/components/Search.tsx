
'use client';

import { useState, useRef, useEffect } from 'react';
import { SearchIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useBeer } from '@/lib/BeerContext';
import { cn } from '@/lib/utils';

export function Search() {
  const { searchTerm, setSearchTerm } = useBeer();
  const [isExpanded, setIsExpanded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isExpanded]);

  const handleClear = () => {
    setSearchTerm('');
    if (document.activeElement === inputRef.current) {
      inputRef.current?.focus();
    }
  }

  return (
    <div
      className={cn(
        "flex items-center justify-end transition-all duration-200",
        isExpanded ? "w-[36vw] min-w-24 max-w-40 sm:w-56 sm:max-w-56" : "w-10"
      )}
    >
      {isExpanded ? (
        <div className="relative w-full">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/85" />
          <Input
            ref={inputRef}
            type="search"
            placeholder="search beers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onBlur={() => { if(!searchTerm) setIsExpanded(false) }}
            className="h-9 w-full border-border/80 bg-background/85 pl-9 pr-8 text-xs sm:text-sm"
          />
          {searchTerm && (
             <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2"
                onClick={handleClear}
            >
                <X className="h-4 w-4" />
                <span className="sr-only">Clear search</span>
            </Button>
          )}
        </div>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 !border-transparent !bg-transparent rounded-full !text-muted-foreground hover:!bg-secondary hover:!text-foreground"
          onClick={() => setIsExpanded(true)}
        >
          <SearchIcon />
          <span className="sr-only">Open Search</span>
        </Button>
      )}
    </div>
  );
}
