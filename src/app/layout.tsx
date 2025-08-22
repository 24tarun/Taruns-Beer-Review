
import React from 'react';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { Header } from '@/components/Header';
import { cn } from '@/lib/utils';
import { Alegreya } from 'next/font/google';
import AdminMode from '@/components/AdminMode';
import { BeerProvider } from '@/lib/BeerContext';
import { Search } from '@/components/Search';
import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { SessionData, sessionOptions } from '@/lib/session';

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
  const cookieStore = await cookies();
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions);
  const isAdmin = session.isAdmin || false;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#FFBF00" />
      </head>
      <body className={cn('min-h-screen bg-background font-sans antialiased', alegreya.variable)}>
        <BeerProvider initialIsAdmin={isAdmin}>
          <div className="relative flex min-h-screen flex-col">
            <Header>
              <Search />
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
