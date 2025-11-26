-- ============================================================================
-- MIGRACIÓN: Añadir rol al token JWT de Supabase
-- ============================================================================
-- Esta migración configura el sistema para que el rol del usuario ('admin' o 'user')
-- se incluya automáticamente en el token JWT de autenticación.
--
-- REQUISITOS PREVIOS:
-- 1. Debe existir una tabla 'profiles' (o ajusta el nombre según tu esquema)
-- 2. La tabla debe tener una columna 'role' de tipo TEXT con valores 'admin' o 'user'
-- 3. La tabla debe tener una columna 'id' de tipo UUID que coincida con auth.users.id
--
-- EJEMPLO DE TABLA:
-- CREATE TABLE public.profiles (
--   id UUID REFERENCES auth.users(id) PRIMARY KEY,
--   role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
--   -- otras columnas...
-- );
-- ============================================================================

-- Función RPC que puede ser llamada desde el cliente para obtener el rol del usuario
-- y actualizar el token con ese rol
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS jsonb AS $$
DECLARE
  user_role TEXT;
  user_id UUID;
BEGIN
  -- Obtener el ID del usuario actual
  user_id := auth.uid();
  
  IF user_id IS NULL THEN
    RETURN jsonb_build_object('role', 'user', 'error', 'Usuario no autenticado');
  END IF;
  
  -- Obtener el rol del usuario desde la tabla de perfiles
  -- Ajusta 'profiles' por el nombre de tu tabla si es diferente
  SELECT role INTO user_role
  FROM public.profiles
  WHERE id = user_id;
  
  -- Si no se encuentra el rol, asignar 'user' por defecto
  IF user_role IS NULL THEN
    user_role := 'user';
  END IF;
  
  -- Retornar el rol
  RETURN jsonb_build_object('role', user_role);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Función para crear/actualizar el perfil del usuario cuando se registra
-- Esto asegura que todos los usuarios tengan un perfil con un rol por defecto
-- También intenta obtener nombre y apellido de user_metadata si están disponibles
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_nombre TEXT;
  user_apellido TEXT;
BEGIN
  -- Intentar obtener nombre y apellido de raw_user_meta_data
  user_nombre := NEW.raw_user_meta_data->>'nombre';
  user_apellido := NEW.raw_user_meta_data->>'apellido';
  
  -- Si no están en raw_user_meta_data, intentar en raw_app_meta_data
  IF user_nombre IS NULL THEN
    user_nombre := NEW.raw_app_meta_data->>'nombre';
  END IF;
  IF user_apellido IS NULL THEN
    user_apellido := NEW.raw_app_meta_data->>'apellido';
  END IF;
  
  INSERT INTO public.profiles (id, role, nombre, apellido)
  VALUES (NEW.id, 'user', user_nombre, user_apellido)
  ON CONFLICT (id) DO UPDATE SET
    nombre = COALESCE(EXCLUDED.nombre, profiles.nombre),
    apellido = COALESCE(EXCLUDED.apellido, profiles.apellido);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger que crea automáticamente un perfil cuando se crea un nuevo usuario
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Función RPC para obtener todos los usuarios con sus emails (solo para admins)
-- Esta función permite a los administradores ver la lista de usuarios registrados
CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE (
  id UUID,
  email TEXT,
  nombre TEXT,
  apellido TEXT,
  role TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
  current_user_role TEXT;
BEGIN
  -- Verificar que el usuario actual es admin
  SELECT role INTO current_user_role
  FROM public.profiles
  WHERE id = auth.uid();
  
  IF current_user_role IS NULL OR current_user_role != 'admin' THEN
    RAISE EXCEPTION 'Solo los administradores pueden ver la lista de usuarios';
  END IF;
  
  -- Retornar todos los usuarios con sus emails
  -- Primero intentar obtener email de profiles si existe, sino de auth.users
  RETURN QUERY
  SELECT 
    p.id,
    COALESCE(
      NULLIF(p.email::TEXT, ''),
      au.email::TEXT
    ) as email,
    p.nombre,
    p.apellido,
    p.role,
    p.created_at
  FROM public.profiles p
  LEFT JOIN auth.users au ON au.id = p.id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Política RLS para permitir a los administradores ver todos los perfiles
-- Esto es necesario para que los admins puedan ver la lista completa de usuarios
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
  ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================================
-- NOTAS IMPORTANTES:
-- ============================================================================
-- 1. El código TypeScript en el cliente ya maneja la obtención del rol y
--    su actualización en el token usando supabase.auth.updateUser()
--
-- 2. Para que el rol aparezca en el token JWT, el cliente debe llamar a:
--    - getUserRole() después del login
--    - Esto actualizará automáticamente los app_metadata del usuario
--
-- 3. El rol se almacena en session.user.app_metadata.role
--
-- 4. Para verificar el rol en el cliente, usa:
--    - getUserRoleFromToken(session) para obtener el rol del token
--    - isAdmin(session) para verificar si es admin
--
-- 5. La función get_all_users() permite a los administradores obtener
--    la lista completa de usuarios con sus emails
--
-- 6. La política RLS "Admins can view all profiles" permite a los administradores
--    ver todos los perfiles en la tabla profiles directamente desde el cliente
-- ============================================================================

