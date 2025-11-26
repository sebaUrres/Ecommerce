# Comando Rápido para Ver Profiles en Consola

## Método Más Rápido (Consola del Navegador)

**Copia y pega esto en la consola del navegador (F12) mientras estás en tu aplicación:**

```javascript
// Reemplaza estas variables con tus valores reales
const SUPABASE_URL = 'TU_SUPABASE_URL';  // Ejemplo: 'https://xxxxx.supabase.co'
const SUPABASE_KEY = 'TU_SUPABASE_ANON_KEY';  // Tu anon key

// Importar y crear cliente
const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Obtener todos los perfiles
const { data, error } = await supabase.from('profiles').select('*');

if (error) {
  console.error('❌ Error:', error);
} else {
  console.table(data);
  console.log('✅ Total de usuarios:', data.length);
  console.log('📋 Datos completos:', data);
}
```

## Método Alternativo (SQL Directo en Supabase)

Ve a: **Supabase Dashboard → SQL Editor** y ejecuta:

```sql
SELECT * FROM public.profiles ORDER BY created_at DESC;
```

## Método Desde el Código (Temporal)

Añade esto temporalmente en cualquier componente React:

```typescript
import { supabase } from './supabaseClient';

// En un useEffect o función
const { data, error } = await supabase.from('profiles').select('*');
if (error) console.error('Error:', error);
else {
  console.table(data);
  console.log('Total:', data.length);
}
```

