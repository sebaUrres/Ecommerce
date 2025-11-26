import { useState } from 'react';
import { supabase } from './supabaseClient';
import { Link } from 'react-router-dom';

export function RegisterPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Pasamos nombre y apellido para que el trigger los pueda usar
        data: {
          nombre: firstName,
          apellido: lastName,
          role: 'user' // Rol por defecto
        }
      }
    });

    if (error) {
      setMessage(`Error: ${error.message}`);
    } else if (data.user) {
      // Usar upsert para crear o actualizar el perfil del usuario
      // Esto asegura que los datos se guarden correctamente incluso si el trigger ya creó el perfil
      const { error: profileError } = await supabase
        .from('profiles')
        .upsert({
          id: data.user.id,
          role: 'user',
          nombre: firstName.trim() || null,
          apellido: lastName.trim() || null
        }, {
          onConflict: 'id'
        })
        .select()
        .single();

      if (profileError) {
        console.error('Error creando/actualizando el perfil:', profileError);
        setMessage(`Registro exitoso, pero hubo un problema al guardar el perfil: ${profileError.message}`);
      } else {
        setMessage('¡Registro exitoso! Revisa tu email para confirmar tu cuenta.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-2xl shadow-lg">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            Crea tu cuenta
          </h2>
          <p className="mt-2 text-gray-600">
            Únete a nuestra comunidad de artesanos y compradores.
          </p>
        </div>
        <form onSubmit={handleRegister} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">Nombre</label>
              <input
                id="firstName" type="text" required value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 transition"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">Apellido</label>
              <input
                id="lastName" type="text" required value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 transition"
              />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
            <input
              id="email" type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-lg focus:ring-amber-500 focus:border-amber-500 transition"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">Contraseña</label>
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
            {loading ? 'Creando...' : 'Registrarse'}
          </button>
          {message && (
            <p className={`text-center ${message.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>
              {message}
            </p>
          )}
        </form>
        <p className="text-center text-gray-600">
          ¿Ya tienes una cuenta?{' '}
          <Link to="/login" className="font-medium text-amber-600 hover:underline">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}