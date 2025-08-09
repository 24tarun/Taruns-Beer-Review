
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

export default function AdminMode() {
  const { isAdmin, setIsAdmin, setAdminPassword } = useBeer();
  const [password, setPassword] = useState('');
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handlePasswordCheck = () => {
    const adminPassword = process.env.NEXT_PUBLIC_ADMIN_PASSWORD;

    if (adminPassword && password === adminPassword) {
      setIsAdmin(true);
      setAdminPassword(password);
      setIsDialogOpen(false);
      setPassword('');
      toast({
        title: 'Admin Mode Enabled',
        description: 'You can now add, edit, and delete beers.',
      });
    } else if (adminPassword) {
      toast({
        variant: 'destructive',
        title: 'Incorrect Password',
        description: 'Please try again.',
      });
    } else {
        toast({
            variant: 'destructive',
            title: 'Admin Not Configured',
            description: 'The admin password is not set in the environment variables.',
        });
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    setAdminPassword('');
    toast({
      title: 'Admin Mode Disabled',
    });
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
        <Input
          type="password"
          placeholder="...."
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
