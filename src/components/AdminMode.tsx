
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

  // Initialize loading state
  useEffect(() => {
    setIsLoading(false);
  }, []);

  if (isLoading) {
    return (
      <Button variant="outline" disabled className="h-9 border-border/80">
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
        setIsAdmin(true);
        setIsDialogOpen(false);
        setPassword('');
        toast({
          title: 'Admin Mode Enabled',
          description: 'You can now add, edit, and delete beers.',
        });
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
          <Button variant="ghost" size="icon" className="h-9 w-9 !border-transparent !bg-transparent rounded-full !text-muted-foreground hover:!bg-secondary hover:!text-foreground">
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

  return (
    <div className="flex items-center gap-2">
      {/* Place AddBeerDialog as a standalone control so it doesn't get unmounted by DropdownMenu */}
      <AddBeerDialog />

      <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-9 w-9 !border-transparent !bg-transparent rounded-full !text-muted-foreground hover:!bg-secondary hover:!text-foreground">
            <Unlock className="h-4 w-4" />
            <span className="sr-only">Admin Menu</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="border-border/80 bg-card">
          <DropdownMenuItem onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

