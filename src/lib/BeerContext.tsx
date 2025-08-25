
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

  // Always check session on mount
  useEffect(() => {
    const clearSessionClient = () => {
      try {
        const url = '/api/clear-session';
        if (typeof navigator !== 'undefined' && 'sendBeacon' in navigator) {
          const blob = new Blob([JSON.stringify({})], { type: 'application/json' });
          (navigator as any).sendBeacon(url, blob);
        } else {
          fetch(url, { method: 'POST', cache: 'no-store', keepalive: true }).catch(() => {});
        }
      } catch {}
    };

    const checkSession = async () => {
      try {
        const response = await fetch('/api/check-session', {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache'
          }
        });
        if (response.ok) {
          const data = await response.json();
          const wasAdmin = isAdmin;
          setIsAdmin(data.isAdmin || false);
          
          // If we were admin but now we're not, show session conflict message
          if (wasAdmin && !data.isAdmin) {
            toast({
              variant: 'destructive',
              title: 'Session Terminated',
              description: 'Your admin session has been terminated. Another session may be active or your session has expired.',
            });
            clearSessionClient();
          }
        } else {
          setIsAdmin(false);
          clearSessionClient();
        }
      } catch (error) {
        console.error('Session check failed:', error);
        setIsAdmin(false);
        clearSessionClient();
      }
    };

    // Check session immediately
    checkSession();

    // Set up frequent session validation (every 30 seconds) for strict security
    const interval = setInterval(checkSession, 30 * 1000);

    // Listen for page visibility changes (new tab, tab switch, etc.)
    const handleVisibilityChange = () => {
      // Check session when tab becomes visible again
      if (!document.hidden) {
        checkSession();
      } else {
        // Immediately logout when tab becomes hidden (user switches away)
        setIsAdmin(false);
        clearSessionClient();
      }
    };

    // Listen for window focus (returning to tab)
    const handleFocus = () => {
      // Check session when returning to tab
      checkSession();
    };

    // Listen for page unload (refresh, navigation, tab close)
    const handleBeforeUnload = () => {
      // Immediately logout on any page unload
      setIsAdmin(false);
      clearSessionClient();
    };

    // Listen for tab close specifically
    const handlePageHide = () => {
      // Immediately logout when page is hidden (tab close, navigation)
      setIsAdmin(false);
      clearSessionClient();
    };

    // Set up inactivity timer (10 minutes)
    let inactivityTimer: NodeJS.Timeout;
    const resetInactivityTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        // Logout after 10 minutes of inactivity
        setIsAdmin(false);
        // Force page refresh to clear any cached state
        window.location.reload();
        clearSessionClient();
      }, 10 * 60 * 1000); // 10 minutes
    };

    // Reset timer on user activity
    const handleUserActivity = () => {
      resetInactivityTimer();
    };

    // Start inactivity timer
    resetInactivityTimer();

    // Add event listeners for user activity
    document.addEventListener('mousedown', handleUserActivity);
    document.addEventListener('keydown', handleUserActivity);
    document.addEventListener('touchstart', handleUserActivity);
    document.addEventListener('scroll', handleUserActivity);

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      clearInterval(interval);
      clearTimeout(inactivityTimer);
      document.removeEventListener('mousedown', handleUserActivity);
      document.removeEventListener('keydown', handleUserActivity);
      document.removeEventListener('touchstart', handleUserActivity);
      document.removeEventListener('scroll', handleUserActivity);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handlePageHide);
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
