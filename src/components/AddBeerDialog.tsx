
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
  location?: string;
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
      let processedFile = file;
      const maxSizeBytes = 4 * 1024 * 1024; // 4MB
      
      // Aggressively compress if needed - NEVER fail, ALWAYS accept the image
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
                // Absolute last resort: use original file and let the server handle it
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
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      
      form.setValue('image', processedFile);
    }
  };

  async function onSubmit(data: BeerFormValues) {
    if (isSubmitting) {
      return; // Prevent multiple submissions
    }
    
    // Validate required fields
    if (!data.name?.trim()) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Beer name is required.",
      });
      return;
    }
    
    if (!data.date) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Date is required.",
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Ensure we have clean data
      const beerPayload = {
        name: data.name.trim(),
        location: data.location?.trim() || undefined,
        date: data.date,
        price: data.price || 0,
        description: data.description?.trim() || '',
        rating: Number(data.rating) || 5,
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
      const errorMessage = error instanceof Error ? error.message : "Could not add beer. Please try again.";
      toast({
        variant: "destructive",
        title: "Upload Failed",
        description: errorMessage,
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

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = String(d.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 !border-transparent !bg-transparent rounded-full !text-muted-foreground hover:!bg-secondary hover:!text-foreground">
          <Plus />
          <span className="sr-only">Add Beer</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-headline uppercase tracking-wide">Add A New Beer</DialogTitle>
          <DialogDescription>
            Fill in the details below to add a new beer to your collection.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Beer Name</label>
            <Input 
              {...form.register('name')} 
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Location</label>
            <Input 
              {...form.register('location')} 
              disabled={isSubmitting}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Tasting Date</label>
              <Input 
                type="date" 
                {...form.register('date')} 
                disabled={isSubmitting}
                value={form.watch('date')}
                onChange={e => form.setValue('date', e.target.value)}
              />
              <div className="text-xs text-muted-foreground mt-1">
                {form.watch('date') && `Selected: ${formatDate(form.watch('date'))}`}
              </div>
            </div>
            <div className="space-y-2">
              <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Price</label>
              <Input 
                type="number" 
                step="0.01" 
                {...form.register('price')} 
                disabled={isSubmitting}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Description</label>
            <textarea 
              {...form.register('description')} 
              className="w-full"
              disabled={isSubmitting}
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
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <label className="font-mono text-xs uppercase tracking-wide text-muted-foreground">Image</label>
            <div className="flex items-center gap-2">
              <Input 
                type="file" 
                accept="image/*" 
                className="flex-grow" 
                onChange={handleFileChange}
                ref={fileInputRef}
                disabled={isSubmitting}
              />
              <Button type="button" variant="outline" size="icon" className="h-10 w-10" disabled>
                <Camera className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full font-mono uppercase tracking-wide" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add Beer'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

