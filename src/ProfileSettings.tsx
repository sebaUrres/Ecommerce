import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import type { Session } from '@supabase/supabase-js';

export function ProfileSettings({ session }: { session: Session }) {
  const [loading, setLoading] = useState(true);
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const getProfile = async () => {
      try {
        setLoading(true);
        const { user } = session;

        const { data, error, status } = await supabase
          .from('profiles')
          .select(`nombre, apellido`)
          .eq('id', user.id)
          .single();

        if (error && status !== 406) throw error;

        if (data) {
          setFirstName(data.nombre || '');
          setLastName(data.apellido || '');
        }
      } catch (error: any) {
        alert(`Error al cargar el perfil: ${error.message}`);
      } finally {
        setLoading(false);
      }
    };

    getProfile();
  }, [session]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const { user } = session;

      const updates = {
        id: user.id,
        nombre: firstName,
        apellido: lastName,
      };

      const { error } = await supabase.from('profiles').upsert(updates);

      if (error) throw error;
      setMessage('¡Perfil actualizado con éxito!');
    } catch (error: any) {
      setMessage(`Error al actualizar: ${error.message}`);
    } finally {
      setLoading(false);
      setTimeout(() => setMessage(''), 3000);
    }
  };

  return (
    <form onSubmit={handleUpdateProfile} className="space-y-6">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">Email</label>
        <input id="email" type="text" value={session.user.email} disabled className="w-full p-2 mt-1 border rounded bg-gray-100 cursor-not-allowed" />
      </div>
      <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">Nombre</label>
            <input id="firstName" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full p-2 mt-1 border rounded" />
          </div>
          <div>
            <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">Apellido</label>
            <input id="lastName" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full p-2 mt-1 border rounded" />
          </div>
        </div>
      </div>
      <button type="submit" disabled={loading} className="w-full py-3 px-4 bg-amber-700 text-white font-semibold rounded-lg hover:bg-amber-800 disabled:opacity-50">
        {loading ? 'Actualizando...' : 'Guardar Cambios'}
      </button>
      {message && <p className={`text-center ${message.startsWith('Error') ? 'text-red-500' : 'text-green-600'}`}>{message}</p>}
    </form>
  );
}