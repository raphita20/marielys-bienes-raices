# Acceso visible al administrador en Vercel

Este directorio se despliega como el proyecto **marielys-administracion** para que exista una segunda tarjeta en el panel de Vercel.

Es un acceso directo estático: al pulsar **Visit**, redirige a `https://marielys-bienes-raices.vercel.app/admin`. No duplica el panel, usuarios, sesiones, inmuebles ni Supabase. No recibe ni almacena contraseñas y no requiere variables de entorno.

- Repositorio: el mismo de la página principal.
- Rama: `main`.
- Root Directory del nuevo proyecto: `admin-access`.
- Framework: Other.
- Configuración de compilación, salida y redirección: `vercel.json` de este directorio.

La web pública y el acceso real de administración conservan sus direcciones originales. `/admin/vista-previa` sigue siendo únicamente una demostración y no interviene en este acceso.
