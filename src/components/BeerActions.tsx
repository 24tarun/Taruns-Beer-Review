
'use client';

import { Button } from '@/components/ui/button';
import { Trash2, Pencil } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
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

export function BeerActions({ beer }: { beer: Beer }) {
  const { toast } = useToast();
  const { removeBeer } = useBeer();

  const handleDelete = () => {
    removeBeer(beer.id);
    toast({
      title: 'Beer Deleted',
      description: `${beer.name} has been removed from the collection.`,
    });
  };

  return (
    <div className="flex gap-2">
      <EditBeerDialog beer={beer} />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size="icon">
            <Trash2 className="h-4 w-4" />
            <span className="sr-only">Delete</span>
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the beer
              "{beer.name}".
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
