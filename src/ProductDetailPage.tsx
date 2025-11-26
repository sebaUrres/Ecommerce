import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from './supabaseClient'; 
import { Product } from './types'; 
import { Footer } from './components/Footer';
import { ImageWithFallback } from './components/figma/ImageWithFallback';
import { ShoppingCart } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';

// 1. Definimos la estructura exacta de una reseña
interface Review {
  user: string;
  score: number;
  comment: string;
  date?: string; // Opcional: podrías guardar la fecha también
}

interface ProductDetailPageProps {
  onAddToCart: (product: Product) => void;
}

export function ProductDetailPage({ onAddToCart }: ProductDetailPageProps) {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estado local de las reseñas (Espejo de la DB)
  const [reviews, setReviews] = useState<Review[]>([]);

  // Estados para inputs del usuario
  const [avgScore, setAvgScore] = useState<number>(0);
  const [userReview, setUserReview] = useState<Review | null>(null); // Si el usuario ya comentó
  
  const [commentInput, setCommentInput] = useState('');
  const [scoreInput, setScoreInput] = useState(0);
  const [saving, setSaving] = useState(false);

  // Sesión
  const [session, setSession] = useState<Session | null>(null);
  
  useEffect(() => {
    supabase.auth.getSession().then(res => setSession(res.data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_evt, session) => {
      setSession(session);
    });
    return () => subscription.unsubscribe();
  }, []);

  const user = session?.user;
  const userName = user?.email || user?.id;

  // Cargar producto
  useEffect(() => {
    async function getProduct() {
      if (!id) {
        setError('No se especificó un producto.');
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const { data, error: dbError } = await supabase
          .from('products')
          .select('*') // Asegúrate de que traiga la columna 'reviews'
          .eq('id', id)
          .single();

        if (dbError) throw dbError;
        if (!data) {
          setError('Producto no encontrado.');
          return;
        }

        setProduct({ ...data, price: Number(data.price) });

        // 2. Procesar Reviews (Si es null en DB, usamos array vacío)
        const currentReviews: Review[] = data.reviews || [];
        setReviews(currentReviews);

        // Calcular Promedio
        if (currentReviews.length > 0) {
          const total = currentReviews.reduce((sum, r) => sum + r.score, 0);
          setAvgScore(total / currentReviews.length);
        } else {
          setAvgScore(0);
        }

        // 3. Verificar si el usuario actual ya tiene una reseña
        if (userName) {
          const existingReview = currentReviews.find(r => r.user === userName);
          if (existingReview) {
            setUserReview(existingReview);
            setScoreInput(existingReview.score);
            setCommentInput(existingReview.comment);
          }
        }

      } catch (err: any) {
        setError('Error al cargar el producto.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    getProduct();
  }, [id, userName]);

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product || !userName) return;

    setSaving(true);

    try {
      // 1. Copiamos el array actual para no mutar estado directamente
      // (Si reviews fuese null/undefined por alguna razón, usamos [])
      const updatedReviews = [...reviews];

      // 2. Buscamos si el usuario ya existe
      const existingIndex = updatedReviews.findIndex(r => r.user === userName);

      const newReviewObject: Review = {
        user: userName,
        score: scoreInput,
        comment: commentInput,
        date: new Date().toISOString() // Opcional: guardamos fecha
      };

      if (existingIndex !== -1) {
        // ACTUALIZAR: Reemplazamos el objeto en esa posición
        updatedReviews[existingIndex] = newReviewObject;
      } else {
        // CREAR: Agregamos al final
        updatedReviews.push(newReviewObject);
      }
      
      // ... dentro de handleSubmitRating

      console.log("Intentando enviar esto a Supabase:", updatedReviews); // <--- AGREGA ESTO
      console.log("ID del producto:", product.id);                       // <--- AGREGA ESTO

      const { data, error: updateError } = await supabase
        .from('products')
        .update({
          reviews: updatedReviews
        })
        .eq('id', product.id)
        .select(); // <--- Agrega .select() para ver si devuelve el dato actualizado

      if (updateError) {
          console.error("ERROR CRÍTICO DE SUPABASE:", updateError); // <--- ESTO TE DIRÁ LA VERDAD
          throw updateError;
      } else {
          console.log("Supabase respondió éxito:", data);
      }

      // 4. Actualizar estado local
      setReviews(updatedReviews);
      setUserReview(newReviewObject); // Ahora sabemos que ya comentó
      
      // Recalcular promedio
      const total = updatedReviews.reduce((sum, r) => sum + r.score, 0);
      setAvgScore(total / updatedReviews.length);

      // Actualizar producto principal en memoria (opcional, por si lo usas en otro lado)
      setProduct(prev => prev ? { ...prev, reviews: updatedReviews } : null); // @ts-ignore si TS se queja del tipo

      alert('¡Tu reseña ha sido guardada!');

    } catch (err: any) {
      console.error('Error al guardar:', err);
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-20">Cargando producto...</div>;
  if (error) return <div className="text-center py-20 text-red-500">{error}</div>;
  if (!product) return <div className="text-center py-20">Producto no encontrado.</div>;

  return (
    <>
      <main className="flex-grow container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row md:gap-12">
          {/* Imagen */}
          <div className="w-[120px] h-[150px] mx-auto md:mx-0 flex-shrink-0 overflow-hidden flex items-center justify-center rounded-xl">
            <ImageWithFallback
              src={product.image_url}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Info Producto */}
          <div className="md:w-4/5 flex flex-col pt-8 md:pt-0 md:pl-8">
            <span className="bg-amber-100 text-amber-800 text-sm font-medium px-3 py-1 rounded-full self-start mb-2">
              {product.category}
            </span>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">{product.name}</h1>
            <p className="text-gray-600 mb-6 text-lg">{product.description}</p>
            
            <div className="mt-auto">
              <p className="text-4xl font-bold text-amber-700 mb-6">
                ${product.price.toFixed(2)}
              </p>
              <button
                onClick={() => onAddToCart(product)}
                className="w-full bg-amber-700 text-white py-3 rounded-lg hover:bg-amber-800 transition-colors flex items-center justify-center gap-2 text-lg font-semibold"
              >
                <ShoppingCart />
                Añadir al Carrito
              </button>
            </div>
          </div>
        </div>

        {/* Sección de Reseñas */}
        <div className="max-w-2xl mx-auto mt-8 rounded-xl bg-white shadow p-8">
          <h2 className="text-2xl font-bold mb-4">Valoración y comentarios</h2>
          
          {/* Header de promedio */}
          <div className="mb-4 flex items-center">
            <span className="text-3xl font-bold text-yellow-500 mr-2">
              {avgScore > 0 ? avgScore.toFixed(1) : '-'}
            </span>
            <div className="text-sm text-gray-500 flex flex-col">
               <span>Puntuación media</span>
               <span>({reviews.length} opiniones)</span>
            </div>
          </div>

          {/* Lista de comentarios */}
          <div className="mb-8 space-y-4">
            {reviews.length === 0 && <p className="italic text-gray-400">No hay comentarios aún.</p>}
            
            {reviews.map((rev, idx) => (
              <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-gray-900 text-sm">{rev.user}</span>
                  <span className="text-yellow-500 text-sm">{'★'.repeat(rev.score)}</span>
                </div>
                <div className="text-gray-700">{rev.comment}</div>
              </div>
            ))}
          </div>

          {/* Formulario */}
          {user ? (
            <form onSubmit={handleSubmitRating} className="border-t pt-6 mt-6">
              <h3 className="text-lg font-semibold mb-3">Deja tu opinión</h3>
              
              <div className="mb-4">
                <label className="block text-gray-700 font-medium mb-1">Puntuación (1-5):</label>
                <div className="flex gap-4 items-center">
                  <input
                    className="w-20 px-3 py-2 text-center border rounded outline-none focus:ring-2 focus:ring-amber-500"
                    type="number"
                    value={scoreInput || ''}
                    min={1}
                    max={5}
                    required
                    onChange={e => setScoreInput(Number(e.target.value))}
                  />
                  <span className="text-yellow-500 text-xl">{'★'.repeat(scoreInput || 0)}</span>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 font-medium mb-1">Tu comentario:</label>
                <textarea 
                  className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-amber-500 outline-none resize-none"
                  rows={3}
                  maxLength={240}
                  placeholder="Escribe aquí..."
                  value={commentInput}
                  onChange={e => setCommentInput(e.target.value)}
                  required
                />
              </div>

              <button 
                className={`w-full py-2 rounded-lg transition-colors font-medium text-white
                  ${saving ? 'bg-gray-400 cursor-not-allowed' : 'bg-amber-700 hover:bg-amber-800'}`}
                type="submit" 
                disabled={saving}
              >
                {saving ? 'Guardando...' : (userReview ? 'Actualizar mi reseña' : 'Publicar reseña')}
              </button>
            </form>
          ) : (
            <div className="bg-amber-50 p-4 rounded-lg text-center">
              <p className="text-amber-800">Inicia sesión para dejar tu puntuación.</p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}