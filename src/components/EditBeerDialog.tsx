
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

const beerFormSchema = z.object({
  name: z.string().min(1, 'Beer name is required'),
  brewery: z.string().min(1, 'Brewery is required'),
  style: z.string().min(1, 'Style is required'),
  location: z.string().min(1, 'Location is required'),
  date: z.string().min(1, 'Date is required'),
  price: z.coerce.number().min(0, 'Price must be positive'),
  description: z.string().min(1, 'Description is required'),
  rating: z.coerce.number().min(0).max(10, 'Rating must be between 0 and 10'),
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      form.setValue('image', file);
    }
  };

  async function onSubmit(data: BeerFormValues) {
    setIsSubmitting(true);
    try {
      const { image, ...beerData } = data;
      
      const updatedBeer: Beer = {
        ...beer,
        ...beerData,
      };

      await updateBeer(updatedBeer, image);

      toast({
        title: 'Beer Updated!',
        description: `${data.name} has been successfully updated.`,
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
          <DialogDescription>Update the details for {beer.name}.</DialogDescription>
        </DialogHeader>
        
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Beer Name *</label>
            <Input 
              {...form.register('name')} 
              placeholder="Enter beer name"
            />
            {form.formState.errors.name && (
              <p className="text-sm text-red-500">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Brewery *</label>
              <Input 
                {...form.register('brewery')} 
                placeholder="Enter brewery name"
              />
              {form.formState.errors.brewery && (
                <p className="text-sm text-red-500">{form.formState.errors.brewery.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Style *</label>
              <Input 
                {...form.register('style')} 
                placeholder="e.g., IPA, Stout"
              />
              {form.formState.errors.style && (
                <p className="text-sm text-red-500">{form.formState.errors.style.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Location *</label>
            <Input 
              {...form.register('location')} 
              placeholder="Where did you try this beer?"
            />
            {form.formState.errors.location && (
              <p className="text-sm text-red-500">{form.formState.errors.location.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tasting Date *</label>
              <Input 
                type="date" 
                {...form.register('date')} 
              />
              {form.formState.errors.date && (
                <p className="text-sm text-red-500">{form.formState.errors.date.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price *</label>
              <Input 
                type="number" 
                step="0.01" 
                min="0"
                {...form.register('price')} 
                placeholder="0.00"
              />
              {form.formState.errors.price && (
                <p className="text-sm text-red-500">{form.formState.errors.price.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description *</label>
            <textarea 
              {...form.register('description')} 
              className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe the taste, aroma, and your experience..."
            />
            {form.formState.errors.description && (
              <p className="text-sm text-red-500">{form.formState.errors.description.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rating (0-10) *</label>
            <Input 
              type="number" 
              step="0.1" 
              min="0" 
              max="10"
              {...form.register('rating')} 
              placeholder="5.0"
            />
            {form.formState.errors.rating && (
              <p className="text-sm text-red-500">{form.formState.errors.rating.message}</p>
            )}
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
