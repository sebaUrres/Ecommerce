# Configuración del Rol en el Token JWT de Supabase

Este documento explica cómo configurar el sistema para que el rol del usuario (`admin` o `user`) se incluya automáticamente en el token JWT de autenticación de Supabase.

## Requisitos Previos

1. **Tabla de Perfiles**: Debe existir una tabla `profiles` (o el nombre que uses) con:
   - `id` (UUID) - Referencia a `auth.users(id)`
   - `role` (TEXT) - Valores: `'admin'` o `'user'`

### Ejemplo de creación de tabla:

```sql
CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  nombre TEXT,
  apellido TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS (Row Level Security)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Política para que los usuarios solo puedan ver su propio perfil
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

-- Política para que los usuarios puedan actualizar su propio perfil
CREATE POLICY "Users can update own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);
```

## Instalación

### Paso 1: Ejecutar la migración SQL

Ejecuta el archivo `supabase/migrations/add_role_to_jwt.sql` en tu base de datos de Supabase:

1. Ve al Dashboard de Supabase
2. Navega a **SQL Editor**
3. Copia y pega el contenido del archivo SQL
4. Ejecuta la migración

### Paso 2: Verificar que el código TypeScript esté actualizado

El código ya está configurado para:
- Obtener el rol de la base de datos después del login
- Actualizar el token JWT con el rol
- Proporcionar funciones helper para verificar el rol

## Uso en el Código

### Obtener el rol del usuario

```typescript
import { getUserRole, getUserRoleFromToken, isAdmin } from './utils/auth';

// Obtener el rol (obtiene de la BD si no está en el token)
const role = await getUserRole(session);

// Obtener el rol directamente del token (más rápido)
const roleFromToken = getUserRoleFromToken(session);

// Verificar si es admin
const admin = await isAdmin(session);
const adminSync = isAdminSync(session); // Versión síncrona
```

### Verificar permisos en componentes

```typescript
import { isAdminSync } from './utils/auth';

function AdminPanel({ session }: { session: Session | null }) {
  if (!isAdminSync(session)) {
    return <div>No tienes permisos para ver esta sección</div>;
  }
  
  return <div>Panel de administración</div>;
}
```

## Cómo Funciona

1. **Al iniciar sesión**: 
   - El usuario se autentica con `signInWithPassword()`
   - `LoginPage` llama a `getUserRole()` que:
     - Busca el rol en la tabla `profiles`
     - Actualiza los `app_metadata` del usuario con el rol
     - Refresca el token para incluir el rol

2. **En el token JWT**:
   - El rol se almacena en `session.user.app_metadata.role`
   - Está disponible en todas las solicitudes autenticadas

3. **Verificación**:
   - `getUserRoleFromToken()` lee el rol directamente del token (rápido)
   - `getUserRole()` obtiene el rol de la BD si no está en el token (más lento pero más confiable)

## Asignar Rol de Administrador

Para asignar el rol de administrador a un usuario:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE id = 'UUID_DEL_USUARIO';
```

O desde el Dashboard de Supabase:
1. Ve a **Authentication > Users**
2. Encuentra el usuario
3. Edita manualmente la tabla `profiles` para cambiar el `role` a `'admin'`

## Troubleshooting

### El rol no aparece en el token

1. Verifica que la tabla `profiles` existe y tiene la columna `role`
2. Verifica que el usuario tiene un registro en `profiles`
3. Asegúrate de que `getUserRole()` se llama después del login
4. Verifica en el navegador (DevTools > Application > Local Storage) que el token se actualizó

### Error al obtener el rol

- Verifica que las políticas RLS permiten al usuario leer su propio perfil
- Verifica que la tabla `profiles` tiene el nombre correcto (ajusta en `src/utils/auth.ts` si es diferente)

## Estructura del Token

El rol se almacena en el token JWT en:
```json
{
  "app_metadata": {
    "role": "admin" // o "user"
  }
}
```

Puedes acceder a él desde:
```typescript
session.user.app_metadata?.role
```

