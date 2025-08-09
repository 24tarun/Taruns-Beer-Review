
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
    <div className={cn("flex items-center justify-end transition-all duration-300", isExpanded ? "w-48" : "w-10")}>
      {isExpanded ? (
        <div className="relative w-full">
          <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            ref={inputRef}
            type="search"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onBlur={() => { if(!searchTerm) setIsExpanded(false) }}
            className="w-full pl-9 pr-8"
          />
          {searchTerm && (
             <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full"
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
          onClick={() => setIsExpanded(true)}
        >
          <SearchIcon />
          <span className="sr-only">Open Search</span>
        </Button>
      )}
    </div>
  );
}
