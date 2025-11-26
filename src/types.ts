export interface Product {
  id: number;
  name: string;
  price: number;
  image_url: string; // Coincide con la columna de la base de datos
  description: string;
  category: string;
}

// Extender el tipo de usuario de Supabase para incluir el rol
export interface UserWithRole {
  id: string;
  email?: string;
  role?: 'admin' | 'user';
}