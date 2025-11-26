# Debug: Emails en la tabla de usuarios

## Pasos para depurar:

1. **Abre la consola del navegador (F12)** cuando cargues la página de usuarios
2. **Revisa los logs** que aparecen:
   - ¿Aparece "✅ Usuarios obtenidos de RPC"?
   - ¿O aparece "⚠️ Función RPC falló"?
   - ¿Qué muestra "Primer usuario de ejemplo"?

3. **Verifica en Supabase SQL Editor** ejecutando:
```sql
-- Verificar si la función existe
SELECT proname, prosrc 
FROM pg_proc 
WHERE proname = 'get_all_users';

-- Probar la función directamente (como admin)
SELECT * FROM get_all_users();
```

4. **Verificar estructura de la tabla profiles**:
```sql
-- Ver las columnas de la tabla profiles
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'profiles' AND table_schema = 'public';

-- Ver si hay una columna email
SELECT * FROM profiles LIMIT 1;
```

5. **Verificar si los emails están en auth.users**:
```sql
-- Esto solo funciona en funciones SECURITY DEFINER
-- Los emails están en auth.users, no en profiles
SELECT id, email FROM auth.users LIMIT 5;
```

## Soluciones posibles:

### Si la función RPC no existe o falla:
Ejecuta esto en Supabase SQL Editor:

```sql
-- Recrear la función get_all_users
CREATE OR REPLACE FUNCTION public.get_all_users()
RETURNS TABLE (
  id UUID,
  email TEXT,
  nombre TEXT,
  apellido TEXT,
  role TEXT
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Si prefieres almacenar emails en profiles:
```sql
-- Añadir columna email a profiles si no existe
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS email TEXT;

-- Copiar emails de auth.users a profiles
UPDATE public.profiles p
SET email = au.email
FROM auth.users au
WHERE p.id = au.id AND (p.email IS NULL OR p.email = '');
```

