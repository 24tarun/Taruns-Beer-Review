'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const beerFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  brewery: z.string().min(2, 'Brewery must be at least 2 characters.'),
  style: z.string().min(2, 'Style must be at least 2 characters.'),
  date: z.string().refine((val) => !isNaN(Date.parse(val)), 'Invalid date format.'),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  rating: z.number().min(0).max(10),
  imageUrl: z.string().url('Please enter a valid URL.'),
});

type BeerFormValues = z.infer<typeof beerFormSchema>;

export default function AdminPage() {
  const { toast } = useToast();
  const [ratingValue, setRatingValue] = useState(5);

  const form = useForm<BeerFormValues>({
    resolver: zodResolver(beerFormSchema),
    defaultValues: {
      name: '',
      brewery: '',
      style: '',
      date: new Date().toISOString().split('T')[0],
      price: 0,
      description: '',
      rating: 5,
      imageUrl: '',
    },
  });

  function onSubmit(data: BeerFormValues) {
    console.log('New beer submitted:', data);
    toast({
      title: 'Beer Added!',
      description: `${data.name} has been successfully added to the collection.`,
      variant: 'default',
    });
    form.reset();
    setRatingValue(5);
  }
  
  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle className="text-3xl font-headline">Add a New Beer</CardTitle>
        <CardDescription>Fill out the details below to add a new beer to the Hopsage collection.</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Beer Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Golden Amber Ale" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <FormField
                control={form.control}
                name="brewery"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brewery</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Valley Brews" {...field} />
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
                      <Input placeholder="e.g., Amber Ale" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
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
                      <Input type="number" step="0.01" placeholder="e.g., 6.99" {...field} />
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
                    <Textarea placeholder="Tasting notes, aroma, appearance..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Image URL</FormLabel>
                    <FormControl>
                      <Input type="url" placeholder="https://placehold.co/600x400.png" {...field} />
                    </FormControl>
                     <FormDescription>
                       URL for the beer's image. Use a placeholder if you don't have one.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating: <span className="font-bold text-primary">{ratingValue.toFixed(1)}</span> / 10</FormLabel>
                  <FormControl>
                    <Slider
                      min={0}
                      max={10}
                      step={0.1}
                      defaultValue={[field.value]}
                      onValueChange={(value) => {
                        field.onChange(value[0]);
                        setRatingValue(value[0]);
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" size="lg" className="w-full bg-accent hover:bg-accent/90">Add Beer</Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
