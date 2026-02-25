'use client';

import Link from 'next/link';
import { Beer } from 'lucide-react';
import React from 'react';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[600px] items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3 whitespace-nowrap text-foreground">
          <Beer className="h-7 w-7 text-primary" />
          <span className="text-xl font-extrabold tracking-tight">Tarun&apos;s Beer Reviews</span>
        </Link>
        <div className="flex items-center gap-1">{children}</div>
      </div>
    </header>
  );
}
