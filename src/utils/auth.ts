import { supabase } from '../supabaseClient';
import type { Session, User } from '@supabase/supabase-js';

/**
 * Obtiene el rol del usuario desde el token JWT o desde la base de datos
 * @param session - La sesión actual de Supabase
 * @returns El rol del usuario ('admin' o 'user'), o 'user' por defecto
 */
export async function getUserRole(session: Session | null): Promise<'admin' | 'user'> {
  if (!session?.user) {
    return 'user';
  }

  // Primero intenta obtener el rol del token JWT (si está configurado)
  const tokenRole = session.user.app_metadata?.role as 'admin' | 'user' | undefined;
  if (tokenRole === 'admin' || tokenRole === 'user') {
    return tokenRole;
  }

  // Si no está en el token, obtén el rol desde la base de datos
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', session.user.id)
      .single();

    if (error) {
      console.error('Error obteniendo el rol del usuario:', error);
      return 'user';
    }

    const role = data?.role as 'admin' | 'user' | undefined;
    if (role === 'admin' || role === 'user') {
      // Actualiza los claims del usuario para que el rol esté en el token
      await updateUserRoleInToken(session.user, role);
      return role;
    }

    return 'user';
  } catch (error) {
    console.error('Error obteniendo el rol del usuario:', error);
    return 'user';
  }
}

/**
 * Actualiza el rol del usuario en los metadatos de la aplicación
 * Esto añade el rol al token JWT para futuras solicitudes
 * @param user - El usuario de Supabase
 * @param role - El rol a asignar
 */
async function updateUserRoleInToken(user: User, role: 'admin' | 'user'): Promise<void> {
  try {
    // Actualiza los app_metadata del usuario con el rol
    const { error } = await supabase.auth.updateUser({
      data: {
        role: role
      }
    });

    if (error) {
      console.error('Error actualizando el rol en el token:', error);
    }
  } catch (error) {
    console.error('Error actualizando el rol en el token:', error);
  }
}

/**
 * Obtiene el rol del usuario desde el token JWT directamente
 * Esta es la forma más rápida de obtener el rol si ya está en el token
 * @param session - La sesión actual de Supabase
 * @returns El rol del usuario o null si no está disponible
 */
export function getUserRoleFromToken(session: Session | null): 'admin' | 'user' | null {
  if (!session?.user) {
    return null;
  }

  const role = session.user.app_metadata?.role as 'admin' | 'user' | undefined;
  if (role === 'admin' || role === 'user') {
    return role;
  }

  return null;
}

/**
 * Verifica si el usuario actual es un administrador
 * @param session - La sesión actual de Supabase
 * @returns true si el usuario es admin, false en caso contrario
 */
export async function isAdmin(session: Session | null): Promise<boolean> {
  const role = await getUserRole(session);
  return role === 'admin';
}

/**
 * Verifica si el usuario actual es un administrador (versión síncrona usando el token)
 * @param session - La sesión actual de Supabase
 * @returns true si el usuario es admin, false en caso contrario
 */
export function isAdminSync(session: Session | null): boolean {
  const role = getUserRoleFromToken(session);
  return role === 'admin';
}

