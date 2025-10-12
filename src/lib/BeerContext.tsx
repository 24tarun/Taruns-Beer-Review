
'use client';

import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { Beer } from '@/lib/types';
import { db } from './firebase'; 
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { addBeerAction, updateBeerAction, removeBeerAction } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';

interface BeerContextType {
  beers: Beer[];
  setBeers: (beers: Beer[]) => void;
  addBeer: (beer: Omit<Beer, 'id' | 'imageUrl'>, imageFile?: File) => Promise<void>;
  updateBeer: (updatedBeer: Beer, imageFile?: File) => Promise<void>;
  removeBeer: (beer: Beer) => Promise<void>;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  sortBy: { value: string; direction: 'asc' | 'desc' };
  setSortBy: (sortBy: { value: string; direction: 'asc' | 'desc' }) => void;
  loading: boolean;
}

const BeerContext = createContext<BeerContextType | undefined>(undefined);
const beersCollectionRef = collection(db, "beers");

// Helper function to sanitize Firestore data
function sanitizeFirestoreData(data: any): any {
  const sanitized: any = {};
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value === 'object' && 'seconds' in value && 'nanoseconds' in value) {
      // This is a Firestore timestamp, convert to ISO string
      const timestamp = value as { seconds: number; nanoseconds: number };
      sanitized[key] = new Date(timestamp.seconds * 1000).toISOString();
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeFirestoreData(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

export function BeerProvider({ children, initialIsAdmin = false }: { children: ReactNode, initialIsAdmin?: boolean }) {
  const [beers, setBeers] = useState<Beer[]>([]);
  const [isAdmin, setIsAdmin] = useState(false); // Always start as false
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<{ value: string; direction: 'asc' | 'desc' }>({ value: 'createdAt', direction: 'desc' });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  // Check session status periodically and manage global timeout
  useEffect(() => {
    let sessionTimeout: NodeJS.Timeout | undefined;

    const checkSession = async () => {
      try {
        const response = await fetch('/api/check-session', { cache: 'no-store' });
        if (!response.ok) throw new Error('Session check failed');

        const data = await response.json();
        const currentlyAdmin = data.isAdmin || false;

        if (isAdmin && !currentlyAdmin) {
          toast({ variant: 'destructive', title: 'Session Terminated', description: 'Your admin session has ended.' });
        }
        setIsAdmin(currentlyAdmin);

        // Only manage timeout if currently admin
        if (currentlyAdmin && data.expiresAt) {
          if (sessionTimeout) clearTimeout(sessionTimeout);
          const remainingTime = data.expiresAt - data.serverTime;
          if (remainingTime > 0) {
            sessionTimeout = setTimeout(() => window.location.reload(), remainingTime);
          }
        } else if (sessionTimeout) {
          clearTimeout(sessionTimeout);
          sessionTimeout = undefined;
        }
      } catch (error) {
        console.error('Session check failed:', error);
        setIsAdmin(false);
      }
    };

    // Clear any expired locks on mount
    fetch('/api/clear-expired-locks', { method: 'POST' }).catch(() => {});
    
    checkSession(); // Initial check
    const interval = setInterval(checkSession, 30 * 1000); // Check every 30 seconds

    // Handle tab close - release the global lock
    const handleBeforeUnload = () => {
      if (isAdmin) {
        // Use sendBeacon with a simple empty body
        // The endpoint will read the session from cookies
        navigator.sendBeacon('/api/logout');
      }
    };

    // Also handle visibility change (when tab becomes hidden)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && isAdmin) {
        navigator.sendBeacon('/api/logout');
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      if (sessionTimeout) clearTimeout(sessionTimeout);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAdmin, toast]);

  useEffect(() => {
    const q = query(beersCollectionRef, orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const beersData = snapshot.docs.map(doc => {
            const data = doc.data();
            // Sanitize the data to convert Firestore timestamps
            const sanitizedData = sanitizeFirestoreData(data);
            return { 
                ...sanitizedData, 
                id: doc.id,
                date: sanitizedData.date || data.date, // Ensure date is properly handled
            } as Beer
        });
        setBeers(beersData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching beers:", error);
        toast({
            variant: "destructive",
            title: "Connection Error",
            description: "Could not connect to the database. Please check your security rules and internet connection.",
        });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const addBeer = async (beerData: Omit<Beer, 'id' | 'imageUrl' | 'rating' | 'price'> & { rating: number; price: number }, imageFile?: File) => {
    try {
      const imageArrayBuffer = imageFile ? await imageFile.arrayBuffer() : undefined;
      await addBeerAction(beerData, imageArrayBuffer);
    } catch (error) {
      console.error('Error in addBeer:', error);
      throw error; // Re-throw to let the component handle it
    }
  };

  const updateBeer = async (updatedBeer: Beer, imageFile?: File) => {
    const imageArrayBuffer = imageFile ? await imageFile.arrayBuffer() : undefined;
    await updateBeerAction(updatedBeer, imageArrayBuffer);
  };

  const removeBeer = async (beer: Beer) => {
    await removeBeerAction(beer);
  };

  return (
    <BeerContext.Provider value={{ beers, setBeers, addBeer, updateBeer, removeBeer, isAdmin, setIsAdmin, searchTerm, setSearchTerm, sortBy, setSortBy, loading }}>
      {children}
    </BeerContext.Provider>
  );
}

export function useBeer() {
  const context = useContext(BeerContext);
  if (context === undefined) {
    throw new Error('useBeer must be used within a BeerProvider');
  }
  return context;
}
