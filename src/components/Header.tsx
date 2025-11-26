import { ShoppingCart, User, LogOut, PlusCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabaseClient';

interface HeaderProps {
  cartItemCount: number;
  onCartClick: () => void;
  session: Session | null;
}

export function Header({ cartItemCount, onCartClick, session }: HeaderProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Error al cerrar sesión:', error);
      } else {
        
        navigate('/');
      }
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  };

  return (
    <header className="bg-white/80 backdrop-blur-md sticky top-0 z-40 border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center gap-2">
              
              <span className="font-bold text-xl text-gray-800">Artesanía</span>
            </Link>
          </div>

          {/* Navegación y Acciones */}
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex gap-4"></nav>

            {/* Botones de usuario */}
            <div className="flex items-center gap-2">
              {session ? (
                // --- Usuario Logueado ---
                <>
                  <Link to="/vender" className="flex items-center gap-2 bg-amber-100 text-amber-800 px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-200 transition-colors">
                    <PlusCircle className="w-4 h-4" />
                    Vender
                  </Link>
                  <button onClick={handleLogout} className="p-2 text-gray-600 hover:text-amber-700 transition-colors" title="Cerrar Sesión">
                    <LogOut className="w-5 h-5" />
                  </button>
                  <Link to="/cuenta" className="p-2 text-gray-600 hover:text-amber-700 transition-colors" title="Mi Cuenta">
                    <User className="w-5 h-5" />
                  </Link>
                </>
              ) : (
                // --- Usuario No Logueado ---
                <>
                  <Link to="/login" className="text-gray-600 hover:text-amber-700 transition-colors text-sm font-medium">
                    Iniciar Sesión
                  </Link>
                  <Link to="/register" className="bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-800 transition-colors">
                    Registrarse
                  </Link>
                </>
              )}
            </div>

            {/* Carrito */}
            <div className="border-l pl-4">
              <button onClick={onCartClick} className="relative p-2 text-gray-600 hover:text-amber-700 transition-colors">
                <ShoppingCart className="w-6 h-6" />
                {cartItemCount > 0 && (
                  <span className="absolute top-0 right-0 block h-5 w-5 rounded-full bg-amber-700 text-white text-xs flex items-center justify-center">
                    {cartItemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
