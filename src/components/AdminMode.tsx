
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
import { Lock, Plus } from 'lucide-react';
import { AddBeerDialog } from './AddBeerDialog';
import type { Beer } from '@/lib/types';

interface AdminModeProps {
    isAdmin: boolean;
    setIsAdmin: (isAdmin: boolean) => void;
    beers: Beer[];
    setBeers: (beers: Beer[]) => void;
}

export default function AdminMode({ isAdmin, setIsAdmin, beers, setBeers }: AdminModeProps) {
  const [password, setPassword] = useState('');
  const { toast } = useToast();

  const handlePasswordCheck = () => {
    // In a real app, this would be a secure check.
    if (password === 'admin') {
      setIsAdmin(true);
      toast({
        title: 'Admin Mode Enabled',
        description: 'You can now add, edit, and delete beers.',
      });
      return true; // Indicate success to close the dialog
    } else {
      toast({
        variant: 'destructive',
        title: 'Incorrect Password',
        description: 'Please try again.',
      });
      return false; // Indicate failure to keep the dialog open
    }
  };

  if (isAdmin) {
    return (
      <div className="flex justify-end mb-4 gap-2">
        <AddBeerDialog beers={beers} setBeers={setBeers} />
        <Button variant="outline" onClick={() => setIsAdmin(false)}>Exit Admin Mode</Button>
      </div>
    );
  }

  return (
    <div className="flex justify-end mb-4">
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">
            <Lock className="mr-2 h-4 w-4" /> Admin Login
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
                // We need a way to close the dialog on success.
                // AlertDialog doesn't have a programmatic close, so we'll click the action button.
                document.getElementById('confirm-password')?.click();
              }
            }}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction id="confirm-password" onClick={(e) => {
              if (!handlePasswordCheck()) {
                e.preventDefault(); // Prevent dialog from closing on incorrect password
              }
            }}>
              Submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
