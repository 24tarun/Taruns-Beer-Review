
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Lock, Unlock, LogOut } from 'lucide-react';
import { AddBeerDialog } from './AddBeerDialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useBeer } from '@/lib/BeerContext';
import { login, logout } from '@/app/actions';

export default function AdminMode() {
  const { isAdmin, setIsAdmin } = useBeer();
  const [password, setPassword] = useState('');
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Check session status on mount
  useEffect(() => {
    const checkSession = async () => {
      try {
        // Make a request to check if we have an active session
        const response = await fetch('/api/check-session', { 
          method: 'GET',
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache'
          }
        });
        if (response.ok) {
          const data = await response.json();
          setIsAdmin(data.isAdmin || false);
        } else {
          setIsAdmin(false);
        }
      } catch (error) {
        console.error('Error checking session:', error);
        setIsAdmin(false);
      } finally {
        setIsLoading(false);
      }
    };

    const handleVisibilityChange = () => {
      // Only check session when tab becomes visible and we're not already loading
      if (!document.hidden && !isLoading) {
        checkSession();
      }
    };

    const handleFocus = () => {
      // Only check session when window regains focus and we're not already loading
      if (!isLoading) {
        checkSession();
      }
    };

    // Check session immediately
    checkSession();

    // Set up less frequent session checks (every 5 minutes) to prevent race conditions
    const interval = setInterval(checkSession, 5 * 60 * 1000);

    // Listen for visibility and focus changes
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [setIsAdmin, isLoading]);

  // Show loading state
  if (isLoading) {
    return (
      <Button variant="ghost" size="icon" disabled>
        <Lock className="h-4 w-4" />
        <span className="sr-only">Loading...</span>
      </Button>
    );
  }

  const handleLogin = async () => {
    if (!password.trim()) {
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'Please enter a password.',
      });
      return;
    }

    const formData = new FormData();
    formData.append('password', password);

    try {
      const result = await login(formData);

      if (result.success) {
        // Verify the session was actually created
        const sessionCheck = await fetch('/api/check-session', { method: 'GET' });
        if (sessionCheck.ok) {
          const sessionData = await sessionCheck.json();
          if (sessionData.isAdmin) {
            setIsAdmin(true);
            setIsDialogOpen(false);
            setPassword('');
            toast({
              title: 'Admin Mode Enabled',
              description: 'You can now add, edit, and delete beers.',
            });
          } else {
            throw new Error('Session not properly set');
          }
        } else {
          throw new Error('Failed to verify session');
        }
      } else {
        toast({
          variant: 'destructive',
          title: 'Login Failed',
          description: result.error || 'Please try again.',
        });
      }
    } catch (error) {
      console.error('Login error:', error);
      toast({
        variant: 'destructive',
        title: 'Login Failed',
        description: 'An error occurred during login. Please try again.',
      });
    }
  };

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        // Verify the session was actually cleared
        const sessionCheck = await fetch('/api/check-session', { method: 'GET' });
        if (sessionCheck.ok) {
          const sessionData = await sessionCheck.json();
          if (!sessionData.isAdmin) {
            setIsAdmin(false);
            setIsMenuOpen(false);
            toast({
              title: 'Admin Mode Disabled',
              description: 'You have been logged out successfully.',
            });
          } else {
            throw new Error('Session not properly cleared');
          }
        } else {
          throw new Error('Failed to verify session');
        }
      } else {
        throw new Error('Logout failed');
      }
    } catch (error) {
      console.error('Logout error:', error);
      // Even if logout fails, clear local state
      setIsAdmin(false);
      setIsMenuOpen(false);
      toast({
        title: 'Admin Mode Disabled',
        description: 'You have been logged out.',
      });
    }
  }

  if (isAdmin) {
    return (
      <div className="flex items-center gap-2">
        <AddBeerDialog />
        <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Unlock />
                    <span className="sr-only">Admin Menu</span>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Logout</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Lock />
          <span className="sr-only">Admin Login</span>
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Admin Access</AlertDialogTitle>
          <AlertDialogDescription>
            Enter your admin password to access beer management features.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <form action={handleLogin}>
          <Input
            type="password"
            name="password"
            placeholder="Enter password..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleLogin();
              }
            }}
          />
        </form>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleLogin}>
            Submit
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
