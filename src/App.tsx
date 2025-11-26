import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { Header } from './components/Header';
import type { Session } from '@supabase/supabase-js';
import { ProductCard } from './components/ProductCard';
import { Cart, CartItem } from './components/Cart';
import { Footer } from './components/Footer';
import { supabase } from './supabaseClient';
import { Product } from './types';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';
import { SellPage } from './SellPage';
import { ProductDetailPage } from './ProductDetailPage';
import { AccountPage } from './AccountPage';
import { ProfileSettings } from './ProfileSettings';

// El contenido de la página principal ahora vivirá en su propio componente
interface HomePageProps {
  session: Session | null;
}

function HomePage({ session, products, onAddToCart }: { session: Session | null, products: Product[], onAddToCart: (product: Product) => void }) {
  const [searchTerm, setSearchTerm] = useState('');

  // Filtrar productos por nombre
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      
      
      {/* Products Section */}
      <section id="productos" className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-gray-900 mb-4">Nuestra Colección</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Explora nuestra selección de productos artesanales únicos, cada uno con su propia historia y carácter.
            </p>
          </div>

          {/* Search Box */}
          <div className="mb-8 max-w-md mx-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Buscar productos por nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 pl-10 pr-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
              />
              <svg
                className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
            {searchTerm && (
              <p className="mt-2 text-sm text-gray-600 text-center">
                {filteredProducts.length} {filteredProducts.length === 1 ? 'producto encontrado' : 'productos encontrados'}
              </p>
            )}
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAddToCart={onAddToCart}
                />
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-500 text-lg">No se encontraron productos que coincidan con "{searchTerm}"</p>
                <button
                  onClick={() => setSearchTerm('')}
                  className="mt-4 text-amber-700 hover:text-amber-800 underline"
                >
                  Limpiar búsqueda
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}

// App.tsx ahora se encarga del enrutamiento Y del estado global
function AppContent() {
  const [session, setSession] = useState<Session | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const navigate = useNavigate(); // 1. Obtenemos la función de navegación

  useEffect(() => {
    // 1. Obtenemos la sesión que pueda existir cuando la app carga
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session) {
        // Asegurar que el rol esté en el token
        const { getUserRole } = await import('./utils/auth');
        await getUserRole(session);
        // Refrescar la sesión para obtener el token actualizado
        await supabase.auth.refreshSession();
        const { data: { session: refreshedSession } } = await supabase.auth.getSession();
        setSession(refreshedSession);
      } else {
        setSession(session);
      }
    });

    // 2. Escuchamos en tiempo real cualquier cambio (login, logout)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      console.log('Auth state changed:', _event, session ? 'session exists' : 'no session');
      
      if (_event === 'SIGNED_OUT') {
        // Cuando el usuario cierra sesión, limpiar inmediatamente
        setSession(null);
        // Limpiar el carrito también
        setCartItems([]);
      } else if (session && _event === 'SIGNED_IN') {
        // Cuando el usuario inicia sesión, obtener el rol y actualizar el token
        const { getUserRole } = await import('./utils/auth');
        await getUserRole(session);
        // Refrescar la sesión para obtener el token actualizado
        await supabase.auth.refreshSession();
        const { data: { session: refreshedSession } } = await supabase.auth.getSession();
        setSession(refreshedSession);
      } else {
        // Para otros eventos (TOKEN_REFRESHED, etc.), actualizar la sesión
        setSession(session);
      }
    });

    async function getProducts() {
      const { data, error } = await supabase.from('products').select('*');
      if (error) {
        console.error('Error fetching products:', error);
      } else if (data) {
        // Mapeamos para asegurar que price sea un número
        const formattedData = data.map(p => ({ ...p, price: Number(p.price) }));
        setProducts(formattedData);
      }
    }

    getProducts();

    // 3. Limpiamos la suscripción cuando el componente se desmonta
    return () => subscription.unsubscribe();
  }, []);

  const handleAddToCart = (product: Product) => {
    // 2. Verificamos si hay sesión antes de añadir al carrito
    if (!session) {
      // Si no hay sesión, redirigimos al login
      navigate('/login');
      return; // Detenemos la ejecución
    }

    setCartItems((prev) => {
      const existingItem = prev.find((item) => item.id === product.id);
      if (existingItem) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (productId: number, quantity: number) => {
    if (quantity < 1) return;
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const handleRemoveItem = (productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const cartItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-white">
      <Header 
        session={session} 
        cartItemCount={cartItemCount} 
        onCartClick={() => setIsCartOpen(true)} 
      />
      <Routes>
        <Route path="/" element={<HomePage session={session} products={products} onAddToCart={handleAddToCart} />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/vender" element={<SellPage />} />
        <Route path="/product/:id" element={<ProductDetailPage onAddToCart={handleAddToCart} />} />
        <Route path="/cuenta" element={<AccountPage />} />
      </Routes>
      <Cart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
      />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
