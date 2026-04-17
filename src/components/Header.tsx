'use client';

import Link from 'next/link';
import { Beer } from 'lucide-react';
import React from 'react';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[600px] items-center justify-between gap-2 px-3 sm:px-4">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-2 text-foreground sm:gap-3">
          <Beer className="h-6 w-6 shrink-0 text-primary sm:h-7 sm:w-7" />
          <span className="truncate text-lg font-extrabold tracking-tight sm:text-xl">Tarun&apos;s Beer Reviews</span>
        </Link>
        <div className="ml-1 flex shrink-0 items-center gap-1">{children}</div>
      </div>
    </header>
  );
}
