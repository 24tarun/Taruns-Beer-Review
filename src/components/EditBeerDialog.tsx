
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
  brewery: z.string().optional(),
  style: z.string().optional(),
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
      brewery: beer.brewery,
      style: beer.style,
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
      // Allow up to 4MB
      const maxSizeBytes = 4 * 1024 * 1024; // 4MB
      let processedFile = file;
      if (file.size > maxSizeBytes) {
        try {
          processedFile = await compressImage(file, 4);
        } catch (error) {
          console.error('Error compressing image:', error);
          // Fallback to original file if compression fails
          processedFile = file;
        }
      }
      form.setValue('image', processedFile);
    }
  };

  async function onSubmit(data: BeerFormValues) {
    setIsSubmitting(true);
    try {
      const { image, ...beerData } = data;
      
      // Provide default values for empty fields, keeping existing values if not changed
      const updatedBeer: Beer = {
        ...beer,
        name: data.name || beer.name,
        brewery: data.brewery || beer.brewery,
        style: data.style || beer.style,
        location: data.location || beer.location,
        date: data.date || beer.date,
        price: data.price || beer.price,
        description: data.description || beer.description,
        rating: data.rating || beer.rating,
      };

      await updateBeer(updatedBeer, image);

      toast({
        title: 'Beer Updated!',
        description: `${updatedBeer.name} has been successfully updated.`,
      });
      setOpen(false);
    } catch (error) {
      console.error("Failed to update beer:", error);
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not update beer. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Pencil />
          <span className="sr-only">Edit Beer</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Beer</DialogTitle>
          <DialogDescription>Update any details you want. All fields are optional!</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Beer Name (Optional)</label>
            <Input 
              {...form.register('name')} 
              placeholder="Enter beer name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Brewery (Optional)</label>
              <Input 
                {...form.register('brewery')} 
                placeholder="Enter brewery name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Style (Optional)</label>
              <Input 
                {...form.register('style')} 
                placeholder="e.g., IPA, Stout"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Location (Optional)</label>
            <Input 
              {...form.register('location')} 
              placeholder="Where did you try this beer?"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tasting Date (Optional)</label>
              <Input 
                type="date" 
                {...form.register('date')} 
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price (Optional)</label>
              <Input 
                type="number" 
                step="0.01" 
                {...form.register('price')} 
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description (Optional)</label>
            <textarea 
              {...form.register('description')} 
              className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe the taste, aroma, and your experience..."
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rating (Optional)</label>
            <Input 
              type="number" 
              step="0.1" 
              {...form.register('rating')} 
              placeholder="5.0"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">New Image (Optional)</label>
            <div className="flex items-center gap-2">
              <Input 
                type="file" 
                accept="image/*" 
                className="flex-grow" 
                onChange={handleFileChange}
              />
              <Button type="button" variant="outline" size="icon" disabled>
                <Camera className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Upload a new photo to replace the current one.
            </p>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Updating...' : 'Update Beer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
