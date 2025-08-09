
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
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useBeer } from '@/lib/BeerContext';
import { CameraCapture } from './CameraCapture';

const beerFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  brewery: z.string().min(2, 'Brewery must be at least 2 characters.'),
  style: z.string().min(2, 'Style must be at least 2 characters.'),
  location: z.string().min(2, 'Location must be at least 2 characters.'),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date format.'),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  rating: z.coerce.number().min(0, 'Rating must be between 0 and 10.').max(10, 'Rating must be between 0 and 10.'),
  image: z.any().refine((files) => files?.[0], 'Image is required.'),
});

type BeerFormValues = z.infer<typeof beerFormSchema>;

export function AddBeerDialog() {
  const { toast } = useToast();
  const { addBeer } = useBeer();
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const imageRef = form.register('image');
  
  const handlePhotoTaken = (imageFile: File) => {
    form.setValue('image', imageFile, { shouldValidate: true });
  };

  async function onSubmit(data: BeerFormValues) {
    setIsSubmitting(true);
    try {
      const { image, ...beerData } = data;
      await addBeer(beerData, image as File);

      toast({
        title: 'Beer Added!',
        description: `${data.name} has been successfully added to the collection.`,
      });
      form.reset();
      setOpen(false);
    } catch (error) {
       console.error("Failed to add beer:", error);
       toast({
        variant: "destructive",
        title: "Upload Failed",
        description: "Could not upload image to Firebase Storage. Please try again.",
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
          <DialogDescription>Fill out the details below to add a new beer to your collection.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Beer Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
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
                      <Input {...field} />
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
                      <Input {...field} />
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
                    <Input {...field} />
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
                      <Input type="date" {...field} />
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
                      <Input type="number" step="0.01" {...field} />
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
                    <Textarea {...field} />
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
                  <FormLabel>Image</FormLabel>
                  <FormControl>
                    <div className="flex items-center gap-2">
                      <Input 
                        type="file" 
                        accept="image/*" 
                        className="flex-grow" 
                        onChange={(e) => field.onChange(e.target.files ? e.target.files[0] : null)}
                      />
                      <CameraCapture onPhotoTaken={(file) => field.onChange(file)} />
                    </div>
                  </FormControl>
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
                    <Input type="number" step="0.1" min="0" max="10" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Adding...' : 'Add Beer'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
