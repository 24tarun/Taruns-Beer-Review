
'use client';

import Link from 'next/link';
import { Beer } from 'lucide-react';
import React from 'react';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="bg-background/80 backdrop-blur-lg border-b border-border sticky top-0 z-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold font-headline text-foreground whitespace-nowrap">
            <Beer className="h-8 w-8 text-primary" />
            <span>Tarun&apos;s Beer Reviews</span>
          </Link>
          <div className="flex items-center gap-4">
            {children}
          </div>
        </div>
      </div>
    </header>
  );
}
