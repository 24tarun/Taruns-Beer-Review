'use client';

import Link from 'next/link';
import { Beer } from 'lucide-react';
import React from 'react';

export function Header({ children }: { children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background backdrop-blur-md">
      <div className="review-shell flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
        <Link href="/" className="flex flex-[1_0_auto] items-center gap-2 text-heading hover:text-primary sm:gap-3">
          <Beer className="h-5 w-5 shrink-0 text-primary" />
          <span className="text-base font-bold sm:text-2xl">Tarun&apos;s Beer Reviews</span>
        </Link>
        <div className="flex shrink-0 items-center gap-1">{children}</div>
      </div>
    </header>
  );
}
