
import React from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import AdminMode from '@/components/AdminMode';
import { BeerProvider } from '@/lib/BeerContext';
import { Search } from '@/components/Search';
import { Sort } from '@/components/Sort';
import { cookies } from 'next/headers';
import { getIronSession } from 'iron-session';
import { sessionOptions, SessionData } from '@/lib/session';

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
    <html lang="en">
      <head>
        <meta name="theme-color" content="#01242e" />
      </head>
      <body className="min-h-screen">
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
