
'use client';

import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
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
import type { Beer } from '@/lib/types';
import { useBeer } from '@/lib/BeerContext';
import { EditBeerDialog } from './EditBeerDialog';
import { useToast } from '@/hooks/use-toast';

export function BeerActions({ beer }: { beer: Beer }) {
  const { removeBeer } = useBeer();
  const { toast } = useToast();

  const handleDelete = async () => {
    try {
      await removeBeer(beer);
      toast({
        title: 'Beer Deleted',
        description: `"${beer.name}" has been removed.`,
      });
    } catch (error) {
      console.error("Error removing beer:", error);
      toast({
        variant: "destructive",
        title: "Deletion Failed",
        description: "Could not remove beer. Please try again.",
      });
    }
  };

  return (
    <div className="flex gap-1 rounded-sm border border-border/70 bg-background/80 p-1 backdrop-blur-sm">
      <EditBeerDialog beer={beer} />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size="icon" className="h-8 w-8">
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Delete</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the beer
              &ldquo;{beer.name}&rdquo; and its image from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
