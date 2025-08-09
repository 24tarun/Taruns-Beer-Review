
'use client';

import React, { useState } from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Inter } from 'next/font/google';
import { beers as allBeers } from '@/lib/data';
import type { Beer } from '@/lib/types';
import AdminMode from '@/components/AdminMode';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [beers, setBeers] = useState<Beer[]>(allBeers);

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('min-h-screen bg-background font-sans antialiased', inter.variable)}>
        <div className="relative flex min-h-screen flex-col">
          <Header>
            <AdminMode isAdmin={isAdmin} setIsAdmin={setIsAdmin} beers={beers} setBeers={setBeers} />
          </Header>
          <main className="flex-1">
            {/* Pass state down to children that need it */}
            {React.cloneElement(children as React.ReactElement, { isAdmin, setIsAdmin, beers, setBeers })}
          </main>
        </div>
        <Toaster />
      </body>
    </html>
  );
}
