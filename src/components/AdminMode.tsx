
'use client';

import { useState } from 'react';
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
import type { Beer } from '@/lib/types';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface AdminModeProps {
    isAdmin: boolean;
    setIsAdmin: (isAdmin: boolean) => void;
    beers: Beer[];
    setBeers: (beers: Beer[]) => void;
}

export default function AdminMode({ isAdmin, setIsAdmin, beers, setBeers }: AdminModeProps) {
  const [password, setPassword] = useState('');
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handlePasswordCheck = () => {
    // In a real app, this would be a more secure check.
    const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD || 'admin';
    if (password === adminPassword) {
      setIsAdmin(true);
      toast({
        title: 'Admin Mode Enabled',
        description: 'You can now add, edit, and delete beers.',
      });
      setIsDialogOpen(false); // Close dialog on success
      setPassword('');
    } else {
      toast({
        variant: 'destructive',
        title: 'Incorrect Password',
        description: 'Please try again.',
      });
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    toast({
      title: 'Admin Mode Disabled',
    });
  }

  if (isAdmin) {
    return (
      <div className="flex items-center gap-2">
        <AddBeerDialog beers={beers} setBeers={setBeers} />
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
            Please enter the admin password to manage the beer collection.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handlePasswordCheck();
            }
          }}
        />
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setPassword('')}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handlePasswordCheck}>
            Submit
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
