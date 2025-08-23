
'use client';

import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Plus, Camera } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useBeer } from '@/lib/BeerContext';
import { compressImage } from '@/lib/utils';

type BeerFormValues = {
  name: string;
  brewery: string;
  style: string;
  location: string;
  date: string;
  price: number;
  description: string;
  rating: number;
  image?: File;
};

export function AddBeerDialog() {
  const { toast } = useToast();
  const { addBeer } = useBeer();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<BeerFormValues>({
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

  // Cleanup effect
  useEffect(() => {
    return () => {
      // Cleanup form state when component unmounts
      form.reset();
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };
  }, [form]);

  // Reset form when dialog opens/closes
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      // Reset form to default values
      const defaultValues = {
        name: '',
        brewery: '',
        style: '',
        location: '',
        date: new Date().toISOString().split('T')[0],
        price: 0,
        description: '',
        rating: 5,
        image: undefined,
      };
      
      form.reset(defaultValues);
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
    setOpen(newOpen);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        // Allow up to 4MB
        const maxSizeBytes = 4 * 1024 * 1024; // 4MB
        let processedFile = file;
        
        if (file.size > maxSizeBytes) {
          try {
            processedFile = await compressImage(file, 4);
          } catch (error) {
            console.error('Error compressing image:', error);
            toast({
              variant: "destructive",
              title: "Image Processing Error",
              description: "Failed to process image. Please try a smaller image.",
            });
            // Clear the file input
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
            return;
          }
        }
        
        form.setValue('image', processedFile);
      } catch (error) {
        console.error('Error handling file:', error);
        toast({
          variant: "destructive",
          title: "File Error",
          description: "Failed to process file. Please try again.",
        });
        // Clear the file input
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    }
  };

  async function onSubmit(data: BeerFormValues) {
    if (isSubmitting) {
      return; // Prevent multiple submissions
    }
    
    setIsSubmitting(true);
    
    try {
      // Ensure we have clean data
      const beerPayload = {
        name: data.name?.trim() || 'Unnamed Beer',
        brewery: data.brewery?.trim() || 'Unknown Brewery',
        style: data.style?.trim() || 'Unknown Style',
        location: data.location?.trim() || 'Unknown Location',
        date: data.date || new Date().toISOString().split('T')[0],
        price: data.price || 0,
        description: data.description?.trim() || 'No description provided',
        rating: data.rating || 5,
      };
      
      // Get the current image file from the form
      const imageFile = form.getValues('image');
      
      await addBeer(beerPayload, imageFile);

      toast({
        title: 'Beer Added!',
        description: `${beerPayload.name} has been successfully added to the collection.`,
      });
      
      // Reset form and clear file input
      const defaultValues = {
        name: '',
        brewery: '',
        style: '',
        location: '',
        date: new Date().toISOString().split('T')[0],
        price: 0,
        description: '',
        rating: 5,
        image: undefined,
      };
      
      form.reset(defaultValues);
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      // Small delay to ensure operation completes before closing dialog
      setTimeout(() => {
        setOpen(false);
      }, 100);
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

  const handleSubmit = form.handleSubmit(async (data) => {
    if (isSubmitting) {
      return;
    }
    await onSubmit(data);
  });

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) {
      return;
    }
    
    // Prevent default form submission
    e.stopPropagation();
    
    await handleSubmit(e);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
        
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Beer Name (Optional)</label>
            <Input 
              {...form.register('name')} 
              placeholder="Enter beer name"
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Brewery (Optional)</label>
              <Input 
                {...form.register('brewery')} 
                placeholder="Enter brewery name"
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Style (Optional)</label>
              <Input 
                {...form.register('style')} 
                placeholder="e.g., IPA, Stout"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Location (Optional)</label>
            <Input 
              {...form.register('location')} 
              placeholder="Where did you try this beer?"
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Tasting Date (Optional)</label>
              <Input 
                type="date" 
                {...form.register('date')} 
                disabled={isSubmitting}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price (Optional)</label>
              <Input 
                type="number" 
                step="0.01" 
                {...form.register('price')} 
                placeholder="0.00"
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Description (Optional)</label>
            <textarea 
              {...form.register('description')} 
              className="w-full min-h-[80px] px-3 py-2 border border-input rounded-md bg-background text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Describe the taste, aroma, and your experience..."
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Rating (Optional)</label>
            <Input 
              type="number" 
              step="0.1" 
              {...form.register('rating')} 
              placeholder="5.0"
              disabled={isSubmitting}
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
                disabled={isSubmitting}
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
