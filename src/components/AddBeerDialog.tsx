
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Plus, Camera } from 'lucide-react';
import { useState, useRef } from 'react';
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

export function AddBeerDialog() {
  const { toast } = useToast();
  const { addBeer } = useBeer();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Track the file input so it can be cleared after submission
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<BeerFormValues>({
    resolver: zodResolver(beerFormSchema),
    defaultValues: {
      name: '',
      brewery: '',
      style: '',
      location: '',
      date: new Date().toISOString().split('T')[0],
      price: 0,
      description: '',
      rating: 5,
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
      const { image } = data;
      
      // Provide default values for empty fields
      const beerPayload = {
        name: data.name || 'Unnamed Beer',
        brewery: data.brewery || 'Unknown Brewery',
        style: data.style || 'Unknown Style',
        location: data.location || 'Unknown Location',
        date: data.date || new Date().toISOString().split('T')[0],
        price: data.price || 0,
        description: data.description || 'No description provided',
        rating: data.rating || 5,
      };
      
      await addBeer(beerPayload, image);

      toast({
        title: 'Beer Added!',
        description: `${beerPayload.name} has been successfully added to the collection.`,
      });
      // Reset the entire form with fresh default values and clear any
      // previously selected file so each submission starts clean
      form.reset({
        name: '',
        brewery: '',
        style: '',
        location: '',
        date: new Date().toISOString().split('T')[0],
        price: 0,
        description: '',
        rating: 5,
        image: undefined,
      });
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setOpen(false);
    } catch (error) {
      console.error("Failed to add beer:", error);
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "Could not add beer. Please try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon">
          <Plus />
          <span className="sr-only">Add Beer</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a New Beer</DialogTitle>
          <DialogDescription>Fill out any details you want. All fields are optional!</DialogDescription>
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
            <label className="text-sm font-medium">Image (Optional)</label>
            <div className="flex items-center gap-2">
              <Input
                type="file"
                accept="image/*"
                className="flex-grow"
                onChange={handleFileChange}
                ref={fileInputRef}
              />
              <Button type="button" variant="outline" size="icon" disabled>
                <Camera className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Upload a photo of the beer. Camera feature coming soon!
            </p>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add Beer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
