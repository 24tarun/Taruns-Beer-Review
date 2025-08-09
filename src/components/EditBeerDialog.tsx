
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Pencil } from 'lucide-react';
import type { Beer } from '@/lib/types';
import { useState } from 'react';
import { useBeer } from '@/lib/BeerContext';
import { CameraCapture } from './CameraCapture';
import { ImageCropper } from './ImageCropper';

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

export function EditBeerDialog({ beer }: { beer: Beer }) {
  const { toast } = useToast();
  const { updateBeer } = useBeer();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<File | null>(null);

  const form = useForm<BeerFormValues>({
    resolver: zodResolver(beerFormSchema),
    defaultValues: {
      name: beer.name || '',
      brewery: beer.brewery || '',
      style: beer.style || '',
      location: beer.location || '',
      date: beer.date ? new Date(beer.date).toISOString().split('T')[0] : '',
      price: beer.price || 0,
      description: beer.description || '',
      rating: beer.rating || 0,
      image: undefined,
    },
  });
  
  const handleFileChange = (file?: File) => {
    if (file) {
      setImageToCrop(file);
    }
  };

  const handlePhotoTaken = (imageFile: File) => {
    setImageToCrop(imageFile);
  };
  
  const handleCroppedImage = (croppedImage: File | null) => {
    if (croppedImage) {
        form.setValue('image', croppedImage, { shouldValidate: true });
    }
    setImageToCrop(null); 
  }

  async function onSubmit(data: BeerFormValues) {
    setIsSubmitting(true);
    try {
      const { image, ...beerData } = data;
      
      const updatedBeerData = {
          name: data.name || '',
          brewery: data.brewery || '',
          style: data.style || '',
          location: data.location || '',
          date: data.date || '',
          price: data.price || 0,
          description: data.description || '',
          rating: data.rating || 0,
      }

      const updatedBeerWithId = { ...beer, ...updatedBeerData };

      await updateBeer(updatedBeerWithId, image);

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
        <Button variant="outline" size="icon">
          <Pencil className="h-4 w-4" />
          <span className="sr-only">Edit</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Beer</DialogTitle>
          <DialogDescription>Update the details for this beer.</DialogDescription>
        </DialogHeader>
        {imageToCrop && <ImageCropper imageFile={imageToCrop} onCropComplete={handleCroppedImage} />}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Beer Name</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="brewery"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brewery</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="style"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Style</FormLabel>
                    <FormControl>
                      <Input {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
             <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <Input {...field} value={field.value ?? ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tasting Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ?? ''}/>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Price</FormLabel>
                    <FormControl>
                      <Input type="number" step="0.01" {...field} value={field.value ?? 0} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} value={field.value ?? ''}/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>New Image (optional)</FormLabel>
                    <FormControl>
                      <div className="flex items-center gap-2">
                         <Input
                          type="file" 
                          accept="image/*" 
                          className="flex-grow" 
                          onChange={(e) => handleFileChange(e.target.files?.[0])}
                        />
                        <CameraCapture onPhotoTaken={handlePhotoTaken} />
                      </div>
                    </FormControl>
                     {form.watch('image') && <p className="text-sm text-muted-foreground mt-2">Image selected: {form.watch('image')?.name}</p>}
                    <FormMessage />
                  </FormItem>
                )}
              />
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating (0-10)</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" min="0" max="10" {...field} value={field.value ?? 0} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
