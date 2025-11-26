import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import type { Session } from '@supabase/supabase-js';
import { Product } from './types';
import { useNavigate } from 'react-router-dom';
import { ProfileSettings } from './ProfileSettings';
import { ImageWithFallback } from './components/figma/ImageWithFallback'; // Asumo que este import es correcto
import { Package, DollarSign, ShoppingCart, Settings, Edit, Trash2, PlusCircle, Users, Shield } from 'lucide-react';
import { isAdmin } from './utils/auth';

type Tab = 'selling' | 'sales' | 'purchases' | 'settings' | 'users';

interface UserProfile {
  id: string;
  nombre?: string;
  apellido?: string;
  role: 'admin' | 'user';
}

export function AccountPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('selling');
  const [isUserAdmin, setIsUserAdmin] = useState(false);

  // Estado para los productos en venta
  const [sellingProducts, setSellingProducts] = useState<Product[]>([]);
  
  // Estado para la lista de usuarios (solo para admins)
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);

  useEffect(() => {
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/login');
        return;
      }
      setSession(session);
      
      // Verificar si el usuario es administrador
      const admin = await isAdmin(session);
      setIsUserAdmin(admin);
      
      setLoading(false);
    };

    getSession();
  }, [navigate]);

  // Función para obtener todos los usuarios (disponible fuera del useEffect)
  const fetchAllUsers = async () => {
    if (!isUserAdmin) {
      return;
    }
    
    setLoadingUsers(true);
    setUsersError(null);
    try {
      // Obtener todos los perfiles de la tabla profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, nombre, apellido, role');

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        setUsersError(`Error al cargar usuarios: ${profilesError.message}`);
        setLoadingUsers(false);
        return;
      }

      if (profiles && profiles.length > 0) {
        // Mapear los perfiles a UserProfile
        const users: UserProfile[] = profiles.map((profile: any) => ({
          id: profile.id || '',
          nombre: profile.nombre || '',
          apellido: profile.apellido || '',
          role: (profile.role === 'admin' || profile.role === 'user' ? profile.role : 'user') as 'admin' | 'user'
        }));

        setAllUsers(users);
      } else {
        setAllUsers([]);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setUsersError('Error inesperado al cargar usuarios');
    } finally {
      setLoadingUsers(false);
    }
  };

  // Efecto para cargar los datos de la pestaña activa
  useEffect(() => {
    if (!session) return;

    const fetchSellingProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('seller_id', session.user.id);
      
      if (error) {
        console.error('Error fetching selling products:', error);
      } else {
        setSellingProducts(data.map(p => ({ ...p, price: Number(p.price) })));
      }
    };

    if (activeTab === 'selling') {
      fetchSellingProducts();
    } else if (activeTab === 'users') {
      if (isUserAdmin) {
        fetchAllUsers();
      } else {
        setAllUsers([]);
        setUsersError('No tienes permisos para ver esta sección');
      }
    }
    // Aquí se añadiría la lógica para las otras pestañas

  }, [session, activeTab, isUserAdmin]);

  const handleDeleteProduct = async (productId: number) => {
    if (!window.confirm('¿Estás seguro de que deseas eliminar este producto? Esta acción no se puede deshacer.')) {
      return;
    }
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', productId);
    if (!error) {
      // Actualizar la lista de productos en venta
      setSellingProducts((products) => products.filter((p) => p.id !== productId));
    } else {
      alert('Error al eliminar el producto.');
      console.error(error);
    }
  };

  if (loading || !session) {
    return <p className="text-center py-20">Cargando...</p>;
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="container mx-auto px-4 py-8 md:py-12">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900">Mi Cuenta</h1>
          <p className="text-gray-600 mt-1">Bienvenido, {session.user.email}</p>
        </div>
        <div className="flex flex-col md:flex-row gap-8 lg:gap-12">
        {/* Menú de Navegación */}
        <aside className="md:w-1/4">
          <nav className="flex flex-col space-y-2">
            <button onClick={() => setActiveTab('selling')} className={`flex items-center gap-3 text-left p-3 rounded-lg transition-colors ${activeTab === 'selling' ? 'bg-amber-100 text-amber-800 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
              <Package className="w-5 h-5" />
              <span>Mis Productos</span>
            </button>
            <button onClick={() => setActiveTab('sales')} className={`flex items-center gap-3 text-left p-3 rounded-lg transition-colors ${activeTab === 'sales' ? 'bg-amber-100 text-amber-800 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
              <DollarSign className="w-5 h-5" />
              <span>Historial de Ventas</span>
            </button>
            <button onClick={() => setActiveTab('purchases')} className={`flex items-center gap-3 text-left p-3 rounded-lg transition-colors ${activeTab === 'purchases' ? 'bg-amber-100 text-amber-800 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
              <ShoppingCart className="w-5 h-5" />
              <span>Mis Compras</span>
            </button>
            <button onClick={() => setActiveTab('settings')} className={`flex items-center gap-3 text-left p-3 rounded-lg transition-colors ${activeTab === 'settings' ? 'bg-amber-100 text-amber-800 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
              <Settings className="w-5 h-5" />
              <span>Ajustes</span>
            </button>
            {isUserAdmin && (
              <button onClick={() => setActiveTab('users')} className={`flex items-center gap-3 text-left p-3 rounded-lg transition-colors ${activeTab === 'users' ? 'bg-amber-100 text-amber-800 font-semibold' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}`}>
                <Users className="w-5 h-5" />
                <span>Usuarios</span>
                <Shield className="w-4 h-4 ml-auto text-amber-600" />
              </button>
            )}
          </nav>
        </aside>

        {/* Contenido de la Pestaña */}
        <main className="md:w-3/4">
          {activeTab === 'selling' && (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">Mis Productos en Venta</h2>
                <button onClick={() => navigate('/vender')} className="flex items-center gap-2 bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-800 transition-colors">
                  <PlusCircle className="w-4 h-4" />
                  <span>Añadir Producto</span>
                </button>
              </div>
              <div className="space-y-4 ">
                {sellingProducts.length > 0 ? sellingProducts.map(product => (
                  <div key={product.id} className="flex items-center gap-4 p-4 border rounded-lg hover:shadow-sm transition-shadow">
                    <ImageWithFallback src={product.image_url} alt={product.name} className="w-20 h-20 object-cover rounded-md" />
                    <div className="flex-grow">
                      <p className="font-semibold text-gray-800">{product.name}</p>
                      <p className="text-sm text-gray-500">{product.category}</p>
                      <p className="text-md font-bold text-amber-700 mt-1">${Number(product.price).toFixed(2)}</p>
                    </div>
                    <div className="flex gap-2">
                      <button className="p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                              onClick={() => handleDeleteProduct(product.id)}
                              title="Eliminar producto">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                )) : (
                  <div className="text-center py-12 border-2 border-dashed rounded-lg">
                    <Package className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Sin productos</h3>
                    <p className="mt-1 text-sm text-gray-500">Aún no has publicado ningún producto.</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {(activeTab === 'sales' || activeTab === 'purchases') && (
            <div className="bg-white p-6 rounded-lg shadow-md text-center py-20">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Próximamente</h2>
              <p className="text-gray-500">Estamos trabajando en esta sección. ¡Vuelve pronto!</p>
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">Ajustes del Perfil</h2>
              <ProfileSettings session={session} />
            </div>
          )}
          {activeTab === 'users' && (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <div className="flex items-center gap-2 mb-6">
                <Users className="w-6 h-6 text-amber-700" />
                <h2 className="text-2xl font-bold text-gray-800">Usuarios Registrados</h2>
              </div>
              {!isUserAdmin ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <Shield className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Acceso Restringido</h3>
                  <p className="mt-1 text-sm text-gray-500">Solo los administradores pueden ver esta sección.</p>
                </div>
              ) : loadingUsers ? (
                <div className="text-center py-12">
                  <p className="text-gray-500">Cargando usuarios...</p>
                </div>
              ) : usersError ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg border-red-200 bg-red-50">
                  <Users className="mx-auto h-12 w-12 text-red-400" />
                  <h3 className="mt-2 text-sm font-medium text-red-900">Error al cargar usuarios</h3>
                  <p className="mt-1 text-sm text-red-600">{usersError}</p>
                  <button 
                    onClick={() => {
                      setUsersError(null);
                      fetchAllUsers();
                    }}
                    className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Reintentar
                  </button>
                </div>
              ) : allUsers.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-center py-3 px-4 font-semibold text-gray-700">Nombre</th>
                        <th className="text-center py-3 px-4 font-semibold text-gray-700">Rol</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allUsers.map((user) => (
                        <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="py-3 px-4 text-center">
                            {user.nombre || user.apellido ? (
                              <span className="font-medium text-gray-800">
                                {user.nombre} {user.apellido}
                              </span>
                            ) : (
                              <span className="text-gray-400 italic">Sin nombre</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.role === 'admin' 
                                ? 'bg-purple-100 text-purple-800' 
                                : 'bg-gray-100 text-gray-800'
                            }`}>
                              {user.role === 'admin' && <Shield className="w-3 h-3 mr-1" />}
                              {user.role === 'admin' ? 'Administrador' : 'Usuario'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="mt-4 text-sm text-gray-500">
                    Total de usuarios: {allUsers.length}
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <Users className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">Sin usuarios</h3>
                  <p className="mt-1 text-sm text-gray-500">No se encontraron usuarios registrados.</p>
                  <button 
                    onClick={() => {
                      if (isUserAdmin) {
                        fetchAllUsers();
                      }
                    }}
                    className="mt-4 px-4 py-2 bg-amber-700 text-white rounded-lg hover:bg-amber-800 transition-colors"
                  >
                    Recargar
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
      </div>
    </div>
  );
}