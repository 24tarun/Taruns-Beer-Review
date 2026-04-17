export interface Beer {
  id: string;
  name: string;
  date: string;
  price?: number;
  description: string;
  rating: number; // out of 10
  imageUrl: string;
  imagePath?: string | null;
  location?: string;
  createdAt?: any;
}
