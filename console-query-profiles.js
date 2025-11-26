// Comando para ejecutar en la consola del navegador
// Asegúrate de estar en la página de tu aplicación

// Opción 1: Usando el cliente Supabase del proyecto
(async () => {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL || 'TU_SUPABASE_URL',
    import.meta.env.VITE_SUPABASE_ANON_KEY || 'TU_SUPABASE_ANON_KEY'
  );
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*');
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.table(data);
    console.log('Total de usuarios:', data.length);
  }
})();

// Opción 2: Si ya tienes supabase disponible globalmente
// (más simple si estás en la app)
(async () => {
  // Ajusta esto según cómo tengas configurado tu supabase
  const { supabase } = await import('./src/supabaseClient.ts');
  // O si está disponible globalmente:
  // const supabase = window.supabase;
  
  const { data, error } = await supabase
    .from('profiles')
    .select('*');
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.table(data);
    console.log('Total de usuarios:', data.length);
  }
})();

