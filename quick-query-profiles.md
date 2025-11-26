# Comandos Rápidos para Ver la Tabla Profiles

## Opción 1: Desde la Consola del Navegador (Más Rápido)

Abre la consola del navegador (F12) y ejecuta:

```javascript
// Si estás en la aplicación y tienes acceso a supabase
const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
const supabase = createClient('TU_SUPABASE_URL', 'TU_SUPABASE_ANON_KEY');

const { data, error } = await supabase.from('profiles').select('*');
if (error) console.error('Error:', error);
else {
  console.table(data);
  console.log('Total:', data.length);
}
```

**O más simple, si puedes acceder al objeto supabase del proyecto:**

```javascript
// En la consola del navegador, después de cargar la página
// Primero necesitas obtener la instancia de supabase
// Puedes hacerlo así:

// 1. Abre las DevTools (F12)
// 2. Ve a la pestaña Console
// 3. Ejecuta esto (ajusta las variables según tu .env):
const supabaseUrl = 'TU_SUPABASE_URL_AQUI';
const supabaseKey = 'TU_SUPABASE_ANON_KEY_AQUI';

const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
const supabase = createClient(supabaseUrl, supabaseKey);

const { data, error } = await supabase.from('profiles').select('*');
if (error) {
  console.error('Error:', error);
} else {
  console.table(data);
  console.log('Total de usuarios:', data.length);
  console.log('Datos completos:', data);
}
```

## Opción 2: Desde Supabase SQL Editor (Más Directo)

Ve al Dashboard de Supabase → SQL Editor y ejecuta:

```sql
SELECT * FROM public.profiles ORDER BY created_at DESC;
```

## Opción 3: Añadir Temporalmente al Código

Añade esto temporalmente en `src/AccountPage.tsx` o en cualquier componente:

```typescript
useEffect(() => {
  const printProfiles = async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*');
    
    if (error) {
      console.error('Error:', error);
    } else {
      console.table(data);
      console.log('Total de usuarios:', data.length);
      console.log('Datos completos:', JSON.stringify(data, null, 2));
    }
  };
  
  printProfiles();
}, []);
```

## Opción 4: Comando Rápido con Fetch (Sin dependencias)

```javascript
// En la consola del navegador
const SUPABASE_URL = 'TU_SUPABASE_URL';
const SUPABASE_KEY = 'TU_SUPABASE_ANON_KEY';

fetch(`${SUPABASE_URL}/rest/v1/profiles?select=*`, {
  headers: {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`
  }
})
.then(r => r.json())
.then(data => {
  console.table(data);
  console.log('Total:', data.length);
  console.log('Datos:', data);
})
.catch(err => console.error('Error:', err));
```

