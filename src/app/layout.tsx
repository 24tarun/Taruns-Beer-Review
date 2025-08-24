
import React from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Alegreya } from 'next/font/google';
import AdminMode from '@/components/AdminMode';
import { BeerProvider } from '@/lib/BeerContext';
import { Search } from '@/components/Search';
import { Sort } from '@/components/Sort';

const alegreya = Alegreya({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata = {
  title: "Tarun's Beer Reviews",
  description: "Your personal beer review collection.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#FFBF00" />
      </head>
      <body className={cn('min-h-screen bg-background font-sans antialiased', alegreya.variable)}>
        <BeerProvider initialIsAdmin={false}>
          <div className="relative flex min-h-screen flex-col">
            <Header>
              <Search />
              <Sort />
              <AdminMode />
            </Header>
            <main className="flex-1">{children}</main>
          </div>
          <Toaster />
        </BeerProvider>
      </body>
    </html>
  );
}
