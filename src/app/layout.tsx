
import React from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Plus_Jakarta_Sans } from 'next/font/google';
import AdminMode from '@/components/AdminMode';
import { BeerProvider } from '@/lib/BeerContext';
import { Search } from '@/components/Search';
import { Sort } from '@/components/Sort';
import { cookies } from 'next/headers';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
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
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  const initialIsAdmin = !!session.isAdmin;

  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#000000" />
      </head>
      <body className={cn('min-h-screen bg-background font-sans antialiased', plusJakartaSans.variable)}>
        <BeerProvider initialIsAdmin={initialIsAdmin}>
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
