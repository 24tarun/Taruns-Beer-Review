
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

export function BeerActions({ beer }: { beer: Beer }) {
  const { toast } = useToast();

  const handleDelete = () => {
    console.log('Deleting beer:', beer.id);
    // Here you would typically call an API to delete the beer.
    // For this example, we'll just show a toast.
    toast({
      title: 'Beer Deleted',
      description: `${beer.name} has been removed from the collection.`,
    });
  };

  const handleEdit = () => {
    console.log('Editing beer:', beer.id);
    // In a real app, this would open a form to edit the beer details.
    // For now, we just show a toast.
    toast({
        title: 'Edit Feature',
        description: `Editing for ${beer.name} is not implemented yet.`,
    });
  }

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="icon" onClick={handleEdit}>
        <Pencil className="h-4 w-4" />
        <span className="sr-only">Edit</span>
      </Button>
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
