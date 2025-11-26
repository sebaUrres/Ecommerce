import { useState } from 'react';
import { supabase } from './supabaseClient';
import { Link } from 'react-router-dom'; // Importamos Link para la navegación
import { getUserRole } from './utils/auth';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
      setLoading(false);
      return;
    }

    if (data.session) {
      // Obtener el rol del usuario y añadirlo al token
      try {
        const role = await getUserRole(data.session);
        
        // Actualizar el token con el rol en los app_metadata
        await supabase.auth.updateUser({
          data: {
            role: role
          }
        });

        // Refrescar la sesión para obtener el token actualizado
        await supabase.auth.refreshSession();
        
        setMessage('¡Has iniciado sesión! Redirigiendo...');
        // Pequeño delay para asegurar que el token se actualice
        setTimeout(() => {
          window.location.href = '/'; // Redirección simple por ahora
        }, 500);
      } catch (err) {
        console.error('Error obteniendo el rol:', err);
        setMessage('¡Has iniciado sesión! Redirigiendo...');
        setTimeout(() => {
          window.location.href = '/';
        }, 500);
      }
    }
    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-lg">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            ¡Bienvenido de vuelta!
          </h2>
          <p className="mt-2 text-gray-600">
            Inicia sesión para continuar en nuestro marketplace.
          </p>
        </div>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
            <input
              id="email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 transition"
            />
          </div>
          <div>
            <div className="flex justify-between items-center">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">Contraseña</label>
              <a href="#" className="text-sm text-amber-600 hover:underline">¿Olvidaste tu contraseña?</a>
            </div>
            <input
              id="password" type="password" required value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 transition"
            />
          </div>
          <button 
            type="submit" 
            disabled={loading} 
            className="w-full py-3 px-4 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-amber-500 transition-all duration-300 disabled:opacity-50"
          >
            {loading ? 'Cargando...' : 'Entrar'}
          </button>
          {message && <p className="text-center text-red-500">{message}</p>}
        </form>
        <p className="text-center text-gray-600">
          ¿No tienes una cuenta?{' '}
          <Link to="/register" className="font-medium text-amber-600 hover:underline">
            Regístrate aquí
          </Link>
        </p>
      </div>
    </div>
  );
}