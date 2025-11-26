import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from './supabaseClient';
import { UploadCloud, Image as ImageIcon, X } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';

export function SellPage() {
  const navigate = useNavigate();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [formState, setFormState] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      if (!session) {
        navigate('/login'); // Si no hay sesión, redirige al login
      }
      setLoading(false);
    };
    getSession();
  }, [navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prevState => ({ ...prevState, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      // Crear URL para la vista previa
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      // Limpiar si el usuario cancela la selección
      setImageFile(null);
      setPreviewUrl(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !imageFile) {
      setMessage('Por favor, completa todos los campos y selecciona una imagen.');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      // 1. Primero, insertamos los datos del producto con una URL temporal.
      //    Esto nos permite verificar las reglas de RLS antes de subir la imagen.
      const { data: productData, error: insertError } = await supabase
        .from('products')
        .insert({
          name: formState.name,
          description: formState.description,
          price: parseFloat(formState.price.replace(',', '.')), // <-- ¡AQUÍ ESTÁ LA CORRECCIÓN!
          category: formState.category,
          image_url: 'uploading...', // URL temporal
          seller_id: session.user.id,
        })
        .select() // Importante: .select() nos devuelve el registro recién creado.
        .single();

      if (insertError) {
        // Si esto falla, es probable que sea por la RLS. El error será claro.
        throw insertError;
      }

      // Si llegamos aquí, la inserción fue exitosa. Ahora subimos la imagen.
      const newProductId = productData.id;
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${newProductId}.${fileExt}`; // Usamos el ID del producto para un nombre único.
      const filePath = `product-images/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, imageFile);

      if (uploadError) {
        // Si la subida de imagen falla, borramos el producto que creamos para no dejar basura.
        await supabase.from('products').delete().eq('id', newProductId);
        throw uploadError;
      }

      // 3. Finalmente, actualizamos el producto con la URL correcta de la imagen.
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(filePath);
      await supabase.from('products').update({ image_url: urlData.publicUrl }).eq('id', newProductId);

      setMessage('¡Producto publicado con éxito! Redirigiendo...');
      setTimeout(() => navigate('/'), 2000);

    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !session) return <p>Cargando...</p>;

  return (
    <>
      <div className="max-w-2xl mx-auto p-8">
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-gray-900">Vender un Producto</h1>
          <p className="text-gray-500 mt-2">Completa los detalles para publicar tu artículo en el marketplace.</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Nombre del producto */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Nombre del producto</label>
            <input id="name" name="name" placeholder="Ej: Taza de cerámica artesanal" onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500" />
          </div>
          
          {/* Descripción */}
          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea id="description" name="description" placeholder="Describe tu producto, sus materiales, técnica, etc." onChange={handleInputChange} required rows={4} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500" />
          </div>

          {/* Precio y Categoría */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">Precio</label>
              <input id="price" name="price" type="number" step="0.01" placeholder="25.99" onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500" />
            </div>
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">Categoría</label>
              <input id="category" name="category" placeholder="Ej: Cerámica" onChange={handleInputChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500" />
            </div>
          </div>

          {/* Carga de Imagen */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Imagen del Producto</label>
            <div className="mt-2 flex items-center justify-center w-full">
              {previewUrl ? (
                // Vista previa de la imagen seleccionada
                <div className="relative w-full p-4 border-2 border-gray-300 border-dashed rounded-lg text-center">
                  <img src={previewUrl} alt="Vista previa" className="mx-auto max-h-48 rounded-lg" />
                  <p className="text-sm text-gray-500 mt-2 truncate">{imageFile?.name}</p>
                  <label htmlFor="file-upload" className="mt-4 inline-block bg-white py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm leading-4 font-medium text-gray-700 hover:bg-gray-50 cursor-pointer">
                    Cambiar
                  </label>
                  <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                </div>
              ) : (
                // Botón para subir imagen
                <label htmlFor="file-upload" className="relative flex flex-col items-center justify-center w-full h-48 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <UploadCloud className="w-10 h-10 mb-3 text-gray-400" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Haz clic para subir</span> o arrastra y suelta
                    </p>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF (MAX. 10MB)</p>
                  </div>
                  <input 
                    id="file-upload" 
                    name="file-upload" 
                    type="file" 
                    className="sr-only" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                    required 
                  />
                </label>
              )}
            </div>
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 px-4 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 disabled:opacity-50">
            {loading ? 'Publicando...' : 'Publicar Producto'}
          </button>
          {message && <p className={`text-center ${message.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>{message}</p>}
        </form>
      </div>
    </>
  );
}