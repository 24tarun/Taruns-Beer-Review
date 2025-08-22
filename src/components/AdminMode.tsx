
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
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

  const handleLogin = async () => {
    const formData = new FormData();
    formData.append('password', password);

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
  };

  const handleLogout = async () => {
    try {
      const result = await logout();
      if (result.success) {
        setIsAdmin(false);
        setIsMenuOpen(false); // Close the dropdown menu
        toast({
          title: 'Admin Mode Disabled',
          description: 'You have been logged out successfully.',
        });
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
