
import React from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Inter } from 'next/font/google';
import AdminMode from '@/components/AdminMode';
import { BeerProvider } from '@/lib/BeerContext';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={cn('min-h-screen bg-background font-sans antialiased', inter.variable)}>
        <BeerProvider>
          <div className="relative flex min-h-screen flex-col">
            <Header>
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
