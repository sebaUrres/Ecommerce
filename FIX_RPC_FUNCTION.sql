-- ============================================================================
-- SOLUCIÓN: Crear/Actualizar función RPC para obtener usuarios con emails
-- ============================================================================
-- Ejecuta este SQL en Supabase SQL Editor para crear/actualizar la función
-- ============================================================================

-- Primero, eliminar la función si existe
DROP FUNCTION IF EXISTS public.get_all_users();

-- Crear la función RPC (sin parámetros para que PostgREST la exponga correctamente)
CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE (
  id UUID,
  email TEXT,
  nombre TEXT,
  apellido TEXT,
  role TEXT
) 
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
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
  
  -- Retornar todos los usuarios con sus emails de auth.users
  RETURN QUERY
  SELECT 
    p.id,
    COALESCE(au.email::TEXT, '') as email,
    p.nombre,
    p.apellido,
    p.role
  FROM public.profiles p
  LEFT JOIN auth.users au ON au.id = p.id;
END;
$$;

-- Dar permisos para ejecutar la función
GRANT EXECUTE ON FUNCTION public.get_all_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_all_users() TO anon;

-- ============================================================================
-- ALTERNATIVA: Si prefieres almacenar emails directamente en profiles
-- ============================================================================
-- Ejecuta esto si quieres copiar los emails de auth.users a profiles:

-- 1. Añadir columna email a profiles si no existe
-- ALTER TABLE public.profiles 
-- ADD COLUMN IF NOT EXISTS email TEXT;

-- 2. Copiar emails de auth.users a profiles (ejecutar una vez)
-- UPDATE public.profiles p
-- SET email = au.email
-- FROM auth.users au
-- WHERE p.id = au.id AND (p.email IS NULL OR p.email = '');

-- 3. Crear trigger para mantener emails sincronizados
-- CREATE OR REPLACE FUNCTION public.sync_user_email()
-- RETURNS TRIGGER AS $$
-- BEGIN
--   UPDATE public.profiles
--   SET email = NEW.email
--   WHERE id = NEW.id;
--   RETURN NEW;
-- END;
-- $$ LANGUAGE plpgsql SECURITY DEFINER;
--
-- DROP TRIGGER IF EXISTS sync_email_on_user_update ON auth.users;
-- CREATE TRIGGER sync_email_on_user_update
--   AFTER UPDATE OF email ON auth.users
--   FOR EACH ROW
--   EXECUTE FUNCTION public.sync_user_email();

