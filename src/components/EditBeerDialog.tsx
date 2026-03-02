
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Pencil, Camera } from 'lucide-react';
import type { Beer } from '@/lib/types';
import { useState } from 'react';
import { useBeer } from '@/lib/BeerContext';
import { compressImage } from '@/lib/utils';

const beerFormSchema = z.object({
  name: z.string().optional(),
  location: z.string().optional(),
  date: z.string().optional(),
  price: z.coerce.number().optional(),
  description: z.string().optional(),
  rating: z.coerce.number().optional(),
  image: z.instanceof(File).optional(),
});

type BeerFormValues = z.infer<typeof beerFormSchema>;

interface EditBeerDialogProps {
  beer: Beer;
}

export function EditBeerDialog({ beer }: EditBeerDialogProps) {
  const { toast } = useToast();
  const { updateBeer } = useBeer();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<BeerFormValues>({
    resolver: zodResolver(beerFormSchema),
    defaultValues: {
      name: beer.name,
      location: beer.location,
      date: beer.date,
      price: beer.price,
      description: beer.description,
      rating: beer.rating,
    },
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      let processedFile = file;
      const maxSizeBytes = 4 * 1024 * 1024; // 4MB
      
      // Aggressively compress if needed
      if (file.size > maxSizeBytes) {
        try {
          // Try 4MB first
          processedFile = await compressImage(file, 4);
        } catch (error) {
          console.error('Compression at 4MB failed, trying 2MB:', error);
          try {
            // If that fails, try 2MB
            processedFile = await compressImage(file, 2);
          } catch (error2) {
            console.error('Compression at 2MB failed, trying 1MB:', error2);
            try {
              // If that fails, try 1MB
              processedFile = await compressImage(file, 1);
            } catch (error3) {
              console.error('Compression at 1MB failed, trying 0.5MB:', error3);
              try {
                // Last resort: 0.5MB
                processedFile = await compressImage(file, 0.5);
              } catch (error4) {
                console.error('All compression attempts failed, using original:', error4);
                // Absolute last resort: use original file
                processedFile = file;
              }
            }
          }
        }
      }
      if (processedFile.size > maxSizeBytes) {
        toast({
          variant: "destructive",
          title: "Image Too Large",
          description: "Please upload an image smaller than 4MB.",
        });
        form.setValue('image', undefined);
        e.target.value = '';
        return;
      }
      form.setValue('image', processedFile);
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  };

  async function onSubmit(data: BeerFormValues) {
    setIsSubmitting(true);
    try {
      const { image } = data;
      
      // Provide default values for empty fields, keeping existing values if not changed
      const updatedBeer: Beer = {
        ...beer,
        name: data.name || beer.name,
        location: data.location || beer.location,
        date: data.date || beer.date,
        price: data.price || beer.price,
        description: data.description || beer.description,
        rating: typeof data.rating === 'number' ? data.rating : Number(data.rating) || beer.rating,
      };

      await updateBeer(updatedBeer, image);

      toast({
        title: 'Beer Updated!',
        description: `${updatedBeer.name} has been successfully updated.`,
      });
      setOpen(false);
    } catch (error) {
      console.error("Failed to update beer:", error);
      const errorMessage = error instanceof Error ? error.message : "Could not update beer. Please try again.";
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <Pencil />
          <span className="sr-only">Edit Beer</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-headline uppercase tracking-wide">Edit Beer</DialogTitle>
          <DialogDescription>Update any details you want. All fields are optional!</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Beer Name</label>
            <Input 
              {...form.register('name')} 
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Location</label>
            <Input 
              {...form.register('location')} 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Tasting Date</label>
              <Input 
                type="date" 
                {...form.register('date')} 
                value={form.watch('date')}
                onChange={e => form.setValue('date', e.target.value)}
              />
              <div className="text-xs text-muted-foreground mt-1">
                {form.watch('date') && `Selected: ${formatDate(String(form.watch('date')) || '')}`}
              </div>
            </div>
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Price</label>
              <Input 
                type="number" 
                step="0.01" 
                {...form.register('price')} 
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Description</label>
            <textarea 
              {...form.register('description')} 
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Rating</label>
            <Input 
              type="number" 
              step="0.1" 
              min={0}
              max={10}
              {...form.register('rating')} 
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">New Image</label>
            <div className="flex items-center gap-2">
              <Input 
                type="file" 
                accept="image/*" 
                className="flex-grow" 
                onChange={handleFileChange}
              />
              <Button type="button" variant="outline" size="icon" className="h-10 w-10" disabled>
                <Camera className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Upload a new photo to replace the current one.
            </p>
          </div>

          <Button type="submit" size="lg" className="w-full font-mono uppercase tracking-wide" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Beer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
