
'use client';

import { useState, useEffect, useRef } from 'react';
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
import { Lock, Unlock, LogOut, Clock } from 'lucide-react';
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
  const [sessionTimeLeft, setSessionTimeLeft] = useState<number | null>(null);
  const sessionEndRef = useRef<number | null>(null);

  // Check session status on mount
  useEffect(() => {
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
          setIsAdmin(data.isAdmin || false);
          if (data.isAdmin && typeof data.expiresAt === 'number') {
            sessionEndRef.current = data.expiresAt;
          } else {
            sessionEndRef.current = null;
          }
        } else {
          setIsAdmin(false);
          sessionEndRef.current = null;
        }
      } catch (error) {
        console.error('Session check failed:', error);
        setIsAdmin(false);
      }
    };

    checkSession();
    setIsLoading(false);
  }, [setIsAdmin]);

  // Session countdown timer
  useEffect(() => {
    if (!isAdmin) {
      setSessionTimeLeft(null);
      return;
    }

    // Use server-provided expiry when available; fallback to 10 minutes from now
    if (!sessionEndRef.current) {
      sessionEndRef.current = Date.now() + (10 * 60 * 1000);
    }

    const updateCountdown = () => {
      const now = Date.now();
      const end = sessionEndRef.current ?? (now + 10 * 60 * 1000);
      const timeLeft = Math.max(0, Math.floor((end - now) / 1000));
      setSessionTimeLeft(timeLeft);
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [isAdmin]);

  // Show warning when session is about to expire
  useEffect(() => {
    if (sessionTimeLeft !== null && sessionTimeLeft <= 30 && sessionTimeLeft > 0) {
      toast({
        variant: 'destructive',
        title: 'Session Expiring Soon',
        description: `Your admin session will expire in ${sessionTimeLeft} seconds. Please save your work.`,
      });
    }
  }, [sessionTimeLeft, toast]);

  if (isLoading) {
    return (
      <Button variant="outline" disabled>
        <Lock className="h-4 w-4 mr-2" />
        Loading...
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
            if (typeof sessionData.expiresAt === 'number') {
              sessionEndRef.current = sessionData.expiresAt;
            } else {
              sessionEndRef.current = Date.now() + (10 * 60 * 1000);
            }
            setIsDialogOpen(false);
            setPassword('');
            toast({
              title: 'Admin Mode Enabled',
              description: 'You can now add, edit, and delete beers. Session expires in 10 minutes. Only ONE session allowed globally.',
            });
          } else {
            throw new Error('Session not properly set');
          }
        } else {
          throw new Error('Failed to verify session');
        }
      } else {
        // Handle session conflict
        if (result.error && result.error.includes('Another admin session is already active')) {
          toast({
            variant: 'destructive',
            title: 'Session Conflict',
            description: 'Another admin session is already active. Only ONE session is allowed globally. Please wait for it to expire or contact the administrator.',
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Login Failed',
            description: result.error || 'Please try again.',
          });
        }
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
      await logout();
      setIsAdmin(false);
      toast({
        title: 'Logged Out',
        description: 'You have been logged out of admin mode.',
      });
    } catch (error) {
      console.error('Logout error:', error);
      toast({
        variant: 'destructive',
        title: 'Logout Failed',
        description: 'An error occurred during logout. Please refresh the page.',
      });
    }
  };

  if (!isAdmin) {
    return (
      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon">
            <Lock className="h-4 w-4" />
            <span className="sr-only">Admin Login</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Enter Admin Password</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="space-y-4">
            <Input
              type="password"
              placeholder="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleLogin();
                }
              }}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogin}>Login</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center gap-2">
      {sessionTimeLeft !== null && sessionTimeLeft > 0 && (
        <div className="flex items-center gap-1 text-sm text-orange-600">
          <Clock className="h-4 w-4" />
          <span>{formatTime(sessionTimeLeft)}</span>
        </div>
      )}
      
      {/* Place AddBeerDialog as a standalone control so it doesn't get unmounted by DropdownMenu */}
      <AddBeerDialog />

      <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon">
            <Unlock className="h-4 w-4" />
            <span className="sr-only">Admin Menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
