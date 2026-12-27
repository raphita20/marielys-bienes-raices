# Marielys Carvajal · Bienes Raíces

## Opiniones, identidad y navegación de fotografías

La galería de las tarjetas carga y decodifica la foto seleccionada en un elemento independiente antes de mostrarla. Conserva la foto y el contador anteriores durante la carga, bloquea toques simultáneos y permite reintentar si falla o tarda más de 15 segundos. Después del primer cambio precarga solo las fotos vecinas. La portada inicial conserva carga diferida. Las pruebas de navegador comprueban cambios de píxeles, cargas lentas y errores, no solo cambios de URL.

- La marca visible, los títulos, los metadatos y la imagen compartida utilizan **Bienes Raíces**, sin conjunción. No se reescriben textos ni fotografías de los inmuebles existentes.
- El campo de usuario de `/admin` se inicia vacío y usa un ejemplo genérico, sin mostrar el identificador de la propietaria. Un gestor de contraseñas del propio navegador todavía puede rellenar credenciales que el usuario haya guardado; ocultar el nombre no reemplaza la autenticación.
- Las tarjetas públicas tienen controles manuales anterior/siguiente y contador de foto en la esquina superior derecha. No avanzan automáticamente. Los botones son independientes de los enlaces de la tarjeta, para no abrir una publicación al pasar de foto. Una sola imagen muestra contador sin flechas; sin imágenes se conserva el marcador de posición.
- `supabase/migrations/007_client_reviews.sql` crea el muro de opiniones; después de `008_review_comment_limit.sql`, aplicar `009_review_comment_limit_200.sql` para el máximo actual: nombre (2–60 caracteres), estrellas (1–5), comentario (10–200 caracteres) y fecha. La fecha se conserva para ordenar las opiniones, pero no se muestra en las tarjetas del muro. El visitante acepta la publicación; no se piden correo, teléfono ni registro. Se muestran como aportes de visitantes, sin afirmar que la contratación esté verificada. No se usa `aggregateRating` ni se inventan valoraciones para buscadores.
- Solo la propietaria puede eliminar opiniones, con confirmación. No hay permisos de actualización ni controles para editar opiniones. Las inserciones directas están deshabilitadas; la función pública valida campos y serializa los envíos. Incluye un intervalo global de 30 segundos, un máximo de 100 envíos/día y comprobación de duplicados durante 24 horas; un registro privado de límites impide que eliminar opiniones reinicie esos límites. El formulario incluye un campo señuelo. **No equivale a CAPTCHA ni garantiza impedir spam dirigido**: alguien podría consumir el cupo público. No se almacenan IP, identificadores de dispositivo ni cookies adicionales para opinar. No se contratan servicios ni planes de pago.
- El listado carga 12 opiniones por página y permite ver más. Las opiniones se publican al enviarlas (sin aprobación previa) y la administradora puede retirarlas. La política de privacidad explica su publicación y retirada.
- Los 13 ejemplos ficticios de `lib/review-examples.ts` se muestran **solo en la demostración administrativa** `/admin/vista-previa`, identificados individualmente y en el aviso de sección. No se insertan en la base ni se presentan como clientes reales. El muro público comienza vacío hasta recibir opiniones auténticas.
- Las copias ZIP actuales respaldan inmuebles y fotos, **no el muro de opiniones**. No confundir la recuperación del catálogo con la recuperación completa de la base.
- Pruebas: `npx playwright test tests/reviews-and-gallery.spec.ts`; `supabase/tests/007_client_reviews.test.sql` comprueba límites y permisos en una transacción que se revierte. Las pruebas de envío del navegador interceptan el servicio y nunca publican opiniones ficticias reales.

Web de venta y alquiler de inmuebles administrada por Marielys Carvajal. Next.js, React, TypeScript y Supabase. Catálogo sin registro público, una única cuenta propietaria del panel privado en `/admin`, fotos en Storage y autorización en PostgreSQL con RLS.

## Estado

- Diseño adaptable a móvil en marfil, rosa suave, carbón y dorado decorativo.
- Monograma MC redibujado con tipografía y elementos vectoriales CSS.
- Catálogo con ubicación, tipo y presupuesto con moneda explícita.
- Tipos: Departamento, Casa, Local, Oficina y Terreno. Los valores antiguos `Apartamento` se muestran y filtran como Departamento sin reescritura masiva. En instalaciones existentes, aplicar `supabase/migrations/003_property_types.sql` para permitir los nuevos tipos.
- Consulta del inmueble con galería y WhatsApp configurable.
- Panel: crear, editar, publicar/ocultar, cambiar estado y eliminar inmuebles.
- Fotos: subir varias, ordenar, elegir portada y eliminar (20 por inmueble, 5 MB por archivo).
- Sin datos inventados, usuarios de prueba ni credenciales incorporadas.
- Sin conexión configurada muestra una página inicial, no una falsa conexión activa.

## Panel de Marielys: pensado para el teléfono

### Pausa de acceso, copias manuales y recuperación

- Tras **3 credenciales incorrectas** en una ventana de 15 minutos, el formulario aplica una pausa de **15 minutos en ese navegador**. Se guarda en almacenamiento local, se conserva al recargar y se comunica a las pestañas del mismo origen. Errores de red o del servicio no se cuentan como contraseña incorrecta. Un acceso autorizado reinicia el contador.
- **No es una barrera del servidor:** borrar los datos, usar otro navegador o llamar directamente al servicio evita esta pausa. No sustituye CAPTCHA, MFA ni control de intentos en el servidor. No se ha activado ningún plan de pago. El hook de verificación de contraseñas de Supabase requiere un plan superior; no se simula como si estuviera instalado.
- Al bloquear, las pestañas activas de ese navegador dejan de mostrar el panel y cierran la sesión local. Si existe una sesión válida se intenta además `signOut({scope:'global'})`, que revoca renovaciones de sesión en otros dispositivos. Sin una sesión válida no se puede efectuar esa revocación. Los tokens ya emitidos pueden continuar siendo válidos hasta expirar: **no se promete cierre inmediato en todos los dispositivos**. Las pruebas de fallos interceptan todas las llamadas Auth; no bloquean a la propietaria real.
- **Copias de seguridad → Ver opciones → Descargar copia de seguridad** produce un ZIP manual con todos los anuncios (incluidos borradores), sus identificadores, fechas, textos, operaciones, precios, estados, publicación, fotos originales y orden/portada. No contiene contraseñas ni claves administrativas. El listado del panel se pagina para que una copia no se corte en el límite por defecto de la API.
- El recordatorio aparece al no haber copia confirmada o al cumplirse **15 días desde «Ya guardé mi copia»**, solamente al abrir/usar el panel de ese navegador. No programa tareas, no envía mensajes ni descarga archivos automáticamente. La confirmación es manual porque el navegador no puede verificar que la persona conservó el ZIP. Borrar el almacenamiento hace reaparecer el aviso.
- **Recuperar una copia** valida proyecto, versión, campos, límites de ZIP, tipos/rutas de fotos y SHA-256 de cada fotografía antes de escribir. Solo admite el formato ZIP sin compresión que genera el panel; límite 250 MB por descarga/selección para limitar memoria en teléfonos. Ante fotos faltantes, cambios concurrentes o errores, no se presenta una copia parcial como completa. Para catálogos mayores se necesita un procedimiento de administrador; no se promete una descarga de tamaño ilimitado.
- La recuperación exige revisar el resumen, aceptar que se repondrán los datos y escribir **RESTAURAR**. Reutiliza fotos idénticas, recupera las que faltan y no sobrescribe archivos diferentes existentes: en ese caso usa una ruta nueva conservando los mismos píxeles y el orden de la copia. La confirmación de metadatos se realiza en una transacción y rechaza cambios concurrentes del catálogo.
- Los anuncios posteriores se conservan por defecto. La opción explícita **«Dejar el catálogo público como en la copia»** los oculta y conserva como borradores, sin eliminarlos definitivamente. Si se interrumpe una respuesta después de intentar guardar, se pide comprobar el resultado antes de repetir; no se borran fotos que pudieran estar ya en uso. Pueden quedar archivos sin referencia si una recuperación se interrumpe; no se hace limpieza destructiva automática.
- Aplicar **una sola vez**, en orden, `supabase/migrations/005_catalog_restore.sql` y `006_restore_photo_uploads.sql`. La primera añade una función de recuperación exclusiva de la propietaria (sin claves privadas en el frontend); la segunda permite a esa misma propietaria cargar fotos en carpetas UUID para recuperar inmuebles que ya no tienen fila. No concede permisos de escritura a visitantes ni a otras cuentas. `supabase/tests/005_catalog_restore.test.sql` comprueba autorización, concurrencia y recuperación exacta y revierte la transacción completa.
- El ZIP recupera **el catálogo y sus fotografías**, no usuarios, contraseñas, configuración del alojamiento, dominio, políticas RLS ni código/diseño. El código se mantiene por separado en GitHub. Para pérdida total, primero se reconstruye la infraestructura, se aplican migraciones y se restablece la cuenta propietaria. Si se crea un proyecto de datos diferente, el administrador debe verificar y migrar el origen de la copia: la importación ordinaria rechaza copias de otros proyectos. Conservar el ZIP privado en dos lugares y mantener los repositorios/credenciales de recuperación bajo control del cliente.
- `next.config.mjs` añade protección contra incrustación en otras webs, tipos de contenido ambiguos, objetos incrustados y filtración innecesaria de referentes. Es una CSP base compatible con Next.js, **no una política restrictiva de scripts ni una garantía anti-XSS**. Mantiene la captura de fotos permitida en el propio sitio. No sustituye revisiones periódicas ni la autorización en la base.
- Pruebas: `npm run test:security-backup`; `npx playwright test tests/browser-security.spec.ts tests/owner-backup.spec.ts`. Recuperación de interfaz se prueba únicamente en la demostración aislada; no se descarga ni restaura automáticamente una copia del catálogo real.

### Ventas, alquileres y solicitudes de propietarios

- Secciones públicas `/ventas` y `/alquileres`, enlazadas desde el menú y las pestañas del catálogo. Inicio conserva el catálogo de alquileres existente. Ambos muestran únicamente inmuebles publicados de la operación elegida; ventas vacías no se rellenan con anuncios ficticios.
- Al agregar o editar, elegir **Vender** o **Alquilar** en el primer paso. Venta usa precio total y estado **Vendido**; alquiler usa precio mensual y estado **Alquilado**. Disponible y Reservado sirven para ambos. Cambiar la operación de un anuncio cerrado restablece Disponible en el borrador del editor; se guarda únicamente al confirmar los cambios.
- La operación se muestra en tarjetas y revisión. Filtros independientes en el panel para Ventas, Alquileres y estados. Cualquier tipo puede venderse o alquilarse; los terrenos no muestran habitaciones ni baños.
- Aplicar `supabase/migrations/004_sale_and_rent.sql` después de las anteriores: añade `operation` con valor inicial Alquiler y validaciones de operación/estado. Conserva precios, textos, fotos, publicaciones y RLS de los registros existentes; no ejecutar de nuevo una migración ya aplicada.
- Formulario **Vende o alquila tu propiedad con Marielys**, en `#propietarios`: nombre, teléfono, intención y ubicación; características, precio y habitaciones opcionales. Las medidas de terreno y construcción se conversan directamente por WhatsApp, sin campos en este formulario. Solo prepara un mensaje a WhatsApp con los datos proporcionados. Requiere consentimiento no premarcado y no guarda solicitudes en Supabase, cookies ni almacenamiento local. El visitante debe enviar el mensaje dentro de WhatsApp; abrir la aplicación no confirma entrega. No crea cuentas ni publica anuncios.
- Política en `/privacidad`: responsable Marielys Carvajal, ubicación confirmada Portoviejo, Manabí, Ecuador, contacto por WhatsApp y correo de privacidad `marielysc20@gmail.com`. Este correo público no cambia el identificador interno de autenticación de la propietaria. No se ha facilitado una dirección de domicilio más específica; no se inventa ni se presenta el aviso como una certificación de cumplimiento. Describe finalidad, base legal, proveedores, transferencias, conservación, derechos y almacenamiento real. No incorpora Google Analytics, píxeles de Meta ni banner de cookies ficticio. Revisar legalmente si cambian la actividad o las prácticas de tratamiento.
- Verificación: `npm run test:catalog`; `npx playwright test tests/sale-and-inquiry.spec.ts`. `npm run test:sales-fixture` comprueba tarjetas, detalle, metadatos e imagen social de una venta con Supabase simulado **solo en el servidor de pruebas local**; no escribe en la base real ni despliega registros ficticios. Requiere compilar con las variables públicas configuradas. No utilizar `MARIELYS_SALES_FIXTURE` ni su precarga `NODE_OPTIONS` en producción.

- `/admin`: acceso privado con **usuario `marielysc` y contraseña**, sin pedir correo personal ni verificaciones por email. Botón para mostrar/ocultar la contraseña y campos de al menos 16 px. Sin Supabase configurado, el acceso queda deshabilitado con una explicación, nunca se simula un inicio de sesión.
- Vista de inmuebles con tarjetas, búsqueda, filtros, estados, borradores y acciones de edición/ocultación/eliminación. Eliminar requiere confirmación.
- Publicación guiada en cuatro pasos: inmueble; ubicación/precio/características; fotos; revisión. Se conservan los campos del esquema original, sin necesidad de otra migración. Parqueos, amueblado, mascotas, servicios, depósito y requisitos se incluyen en la descripción, con una guía de escritura opcional.
- Al crear un inmueble se guarda un borrador antes de cargar fotos. Los cambios de texto de anuncios existentes se guardan al terminar; las fotos se guardan inmediatamente. El panel explica esta diferencia.
- Galería múltiple o cámara (según soporte y permisos del teléfono), selección de portada y botones para ordenar sin arrastrar.
- Optimización local de fotos: originales de hasta 25 MB se convierten secuencialmente a JPG, lado mayor máximo 1920 px y archivo final de hasta 5 MB. Se elimina metadata EXIF al recodificar. HEIC/HEIF solo puede convertirse si el navegador es capaz de decodificarlo; en caso contrario se muestra cómo usar JPG.
- Botonera persistente al pie con zona segura del dispositivo, textos legibles y paleta clara independiente de la preferencia oscura.
- La recuperación de contraseña se gestiona por el administrador mediante la API administrativa de Supabase; no depende de un buzón de correo.

### Demostración sin datos reales

`/admin/vista-previa` permite validar el diseño y el flujo completo desde cualquier teléfono. Está marcado como **demostración**, usa exclusivamente registros ficticios en memoria y archivos locales temporales; no crea clientes Supabase ni accede a datos privados. Los cambios se pierden al recargar. No permite saltarse la autorización de `/admin` ni publica en el catálogo real. No contiene credenciales de prueba.

Para probar el panel con perfiles Android/Chromium e iPhone/WebKit:

```sh
npx playwright install chromium webkit
npm run build
npm run test:owner
```

Se prueban acceso sin autorización, búsqueda y filtros, validación por pasos, borradores, carga/reducción de fotos, portada, publicación de demostración, ocultación, edición, eliminación, rechazo de archivos incompatibles y diseño a 320 px. Son pruebas de interfaz con el almacén aislado de demostración; la integración con Supabase/RLS necesita verificarse por separado con el proyecto real.

**Contacto confirmado:** WhatsApp +593 98 690 2559 y TikTok @bienesraicesmarielys. La moneda se indica en cada publicación. La sección de presentación utiliza el retrato proporcionado por el propietario, optimizado a WebP en `public/images/marielys-carvajal.webp`, sin alterar sus rasgos. Se muestra con encuadre circular y tamaños adaptables mediante `next/image`. La portada usa la foto proporcionada `foto-mc-mostrando.jpeg`, optimizada sin recorte ni metadatos en `public/images/marielys-mostrando-propiedad.webp`. Conserva la proporción completa para mostrar rostro, mano y vivienda. La tarjeta «Un lugar para ti / El comienzo de algo bonito» queda debajo de la imagen para no taparla; ya no se muestra el aviso de imagen de inspiración.

Los enlaces al panel privado no se publican en inicio, ventas, alquileres, privacidad ni fichas de inmuebles. `/admin` y el acceso directo de administración siguen funcionando; retirar un enlace no sustituye la autenticación y los permisos existentes. Verificación: `npx playwright test tests/hero-and-navigation.spec.ts`.

## Legibilidad

- Fuente de sistema Segoe UI / Arial, sin descargas de fuentes externas.
- Títulos sin cursivas, con peso medio/alto. Párrafos de 18 px; menús, filtros y formularios de 16 px; notas de al menos 14 px.
- Texto principal `#242122`, secundario `#494144` y botones vino `#7E3547`. El dorado claro se reserva para decoración.
- Contrastes calculados: principal sobre marfil 14,95:1; secundario sobre marfil 9,27:1 y sobre rosa 7,71:1; blanco sobre botón vino 8,44:1.
- La tipografía no se reduce en móvil. Buscador en una columna en pantallas pequeñas y controles táctiles de al menos 44 px.
- Paleta clara fija: `color-scheme: only light` tanto en HTML inicial como en CSS y metadatos, con alternativa `light` para navegadores antiguos. Se añade `supported-color-schemes: light` para versiones antiguas de Safari y `theme-color: #faf7f4` para navegadores compatibles. No se desactivan los ajustes de accesibilidad de colores forzados; extensiones o filtros de inversión del dispositivo pueden seguir alterando la pantalla. La barra y los menús del navegador pertenecen al navegador: el sitio solo puede sugerir su color, no controlar toda su interfaz.
- Revisión de la portada sin desbordamiento horizontal a 320, 390, 768 y 1280 px. La compilación de producción pasa. Esto no sustituye las pruebas con datos reales y la revisión de integración de Supabase.

## Desarrollo local

Node.js 22.22 o posterior compatible con Next.js 16.

```sh
npm ci
```

Copiar `.env.example` a `.env.local` y completar los valores públicos del proyecto. Nunca usar una clave `service_role`/secret en variables `NEXT_PUBLIC_*` ni subir claves privadas a GitHub.

```sh
npm run dev
```

Abrir http://localhost:3000. Para verificar:

```sh
npm run typecheck
npm run build
npm audit
```

### Pruebas de apariencia móvil

```sh
npx playwright install chromium webkit
npm run build
npm run test:theme
```

Las pruebas usan Chromium con perfil Android y WebKit con perfil iPhone, comparan la paleta al cambiar de preferencia clara a oscura, verifican el HTML sin JavaScript y revisan el panel privado. En Chromium se activa además `Emulation.setAutoDarkModeOverride` para probar la exclusión del oscurecimiento automático. Las capturas quedan en `test-results/`, excluido de Git. Son pruebas de motores y perfiles emulados, no certificación en teléfonos físicos ni en todas las versiones de Chrome/Safari.

Para ejecutar las mismas pruebas contra la web publicada (PowerShell):

```powershell
$env:PLAYWRIGHT_BASE_URL = 'https://marielys-bienes-raices.vercel.app'
npm run test:theme
```

Fuentes: [Chrome: exclusión de Auto Dark Theme](https://developer.chrome.com/blog/auto-dark-theme#how-to-opt-out-of-auto-dark-theme), [WebKit: soporte de modo oscuro y nombre heredado](https://webkit.org/blog/8840/dark-mode-support-in-webkit/). No se utilizan filtros de inversión, imágenes de fondo ficticias ni desactivación de ajustes de accesibilidad para engañar al navegador.

## Configurar Supabase

1. Crear un proyecto Supabase nuevo.
2. Ejecutar **una vez** `supabase/migrations/001_initial.sql` desde SQL Editor. Crea tablas, permisos y bucket. Si ya existe contenido en ese proyecto, revisar antes de ejecutar: no es una migración para aplicar sobre tablas existentes con el mismo nombre.
   Si el esquema ya se creó con la versión anterior del script y se desactivaron los permisos automáticos al crear el proyecto, aplicar `supabase/migrations/002_service_role_permissions.sql`. Añade permisos administrativos únicamente a `service_role`; no da acceso adicional a visitantes ni a otras cuentas.
3. En Authentication, desactivar **Allow new users to sign up**. El frontend no contiene registro, pero es necesario desactivarlo también en el servicio.
4. Crear la cuenta **sin correo personal** desde una computadora de confianza, con Node.js instalado y las dependencias del proyecto disponibles:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\create-owner.ps1
```

El asistente solicita la Project URL, la clave privada `secret`/`service_role` y la contraseña de `marielysc` dos veces. Los campos privados están ocultos, se envían por stdin a la API oficial de administración y no se guardan en archivos, argumentos de procesos, Git ni el frontend. La contraseña debe tener al menos 10 caracteres y cumplir las reglas adicionales configuradas en Supabase. La clave privada se utiliza **solo para esta operación administrativa**, nunca como variable `NEXT_PUBLIC_*` ni en el chat.

5. El asistente crea la cuenta mediante `auth.admin.createUser` y la asigna a `site_owner`. No hace falta insertar UUID manualmente. Si ya existe una propietaria, se detiene sin reemplazarla ni cambiar contraseñas. Si una operación queda incompleta, muestra que hace falta revisar el estado antes de repetirla.

**Detalle técnico:** Supabase Auth requiere un identificador con formato email para su API de contraseña. `owner-identity.mjs` convierte el nombre de usuario a un alias interno bajo el dominio reservado `.invalid`, no a un correo real. La cuenta se crea confirmada desde la API administrativa: Marielys nunca necesita aportar un correo, tener un buzón ni confirmar mensajes. No se insertan contraseñas ni registros manualmente en las tablas internas `auth.users`/`auth.identities`. La autorización sigue dependiendo del UUID de `site_owner`, no de metadatos modificables del usuario. Una cuenta creada anteriormente con otro identificador debe migrarse por la API administrativa conservando su UUID; el asistente no la modifica automáticamente.

6. Completar `.env.local` con la URL y la clave **publishable** del proyecto (la clave `anon` heredada también funciona). La clave pública está diseñada para estar en el navegador: la protección real son las políticas RLS.
7. `NEXT_PUBLIC_WHATSAPP_NUMBER` permite cambiar el contacto en formato internacional, solo dígitos y sin `+`. Si se omite, se usa el número confirmado `593986902559` de `lib/site.ts`.
8. Ingresar en `/admin` con **`marielysc` y su contraseña**. Completar los pasos del inmueble, subir fotos y revisar antes de publicar.

Para verificar normalización y validación del nombre de usuario: `npm run test:identity`. La creación real de la cuenta requiere el proyecto Supabase y una clave administrativa introducida de forma privada; no se debe dar por ejecutada al compilar o al probar la demostración.

### Recuperación privada y comprobación de un acceso existente

`scripts/repair-owner-private.mjs` permite reparar exclusivamente la cuenta propietaria existente mediante la API oficial, después de autorizar la CLI de Supabase. Requiere las variables locales `OWNER_PROJECT_REF`, `OWNER_USER_ID`, `OWNER_PUBLIC_KEY`, `OWNER_REPAIR_REPORT` y, opcionalmente, `OWNER_REPAIR_SCREENSHOT`. Las claves administrativas se obtienen desde la sesión CLI y se mantienen en memoria, nunca en el frontend ni en el repositorio.

Antes de permitir cambios comprueba que el UUID, identificador de autenticación y registro de `site_owner` corresponden a la misma cuenta. Abre en el navegador un formulario local de un solo uso, limitado a `127.0.0.1`, con ruta aleatoria, validación de origen/Host, CSP y sin caché. La contraseña nueva se escribe únicamente allí; no se guarda en el informe ni en archivos ni se imprime en consola. No reutilizar contraseñas compartidas en conversaciones.

Tras actualizar la contraseña, comprueba un inicio de sesión real con la clave pública, el RPC `is_site_owner`, la lectura autorizada del catálogo y un inicio de sesión por el formulario de producción hasta llegar a “Mis inmuebles”. Solo entonces emite un informe de éxito. Conserva el UUID, inmuebles y fotos. El formulario caduca después de 15 minutos y se cierra tras una comprobación exitosa. No sustituye la política de contraseñas del proyecto ni supone que una contraseña exista solo porque el registro de usuario tenga un hash.

### Almacenamiento y privacidad

Las fotos del bucket `property-photos` son **públicas**, incluso si el anuncio está en borrador y alguien conserva su URL. Ocultar un anuncio lo retira del catálogo, pero no revoca los enlaces a sus imágenes. No subir documentos, contratos, cédulas, imágenes confidenciales ni archivos con datos sensibles. Eliminar una foto borra su objeto de Storage, aunque cachés ajenas pueden conservar copias temporalmente.

Solamente la cuenta propietaria puede cargar/listar/borrar objetos del bucket. Las subidas se limitan a JPG, PNG y WebP con un límite de 5 MB a nivel de bucket y cliente. Los borradores no se pueden leer desde la API pública. Las validaciones de precio, tipo, estado y campos obligatorios también se aplican en SQL.

Base de datos y Storage no comparten transacciones. Si falla una limpieza de archivos se informa en el panel para revisar Storage. Eliminar un inmueble primero lo oculta, después borra las fotos y finalmente el registro. Si falla un paso se puede reintentar; no se afirma que la operación terminó correctamente.

## Publicación en Vercel

### Buscador, privacidad y posicionamiento

- Ubicaciones: comparación sin diferencias de mayúsculas, tildes o espacios; sugerencias sin ciudades duplicadas; búsqueda por ciudad/sector y tolerancia limitada a una errata. No reescribe registros existentes.
- Títulos genéricos: se amplían solo al mostrarlos; conserva el título original en Supabase. Etiquetas singulares/plurales en tarjetas, detalles y panel.
- `/privacidad`: aviso sobre consultas, proveedores, almacenamiento de sesión y derechos; revisar si cambian las prácticas reales.
- `/robots.txt` excluye el panel; `/sitemap.xml` incluye inicio, privacidad y únicamente inmuebles publicados. No sustituyen autorización ni garantizan indexación.
- Cada inmueble publicado tiene imagen Open Graph con foto, título y precio en `/inmuebles/[id]/opengraph-image`. No genera imágenes de borradores. Las redes pueden mantener vistas previas en caché.
- Metadatos canónicos, JSON-LD, favicon MC, icono Apple e imagen general. Al cambiar dominio, actualizar `lib/site.ts`. Regenerar imagen general: `node scripts/generate-share-image.mjs` (usa Sharp incluido por Next.js).
- Registro cerrado mediante `supabase/config.toml`: `enable_signup=false`, contraseña mínima de 10 caracteres. El acceso sigue limitado al UUID de `site_owner`.
- Pruebas: `npm run test:catalog` y `npx playwright test tests/public-features.spec.ts`; esta última consulta publicados sin modificar datos.

1. Importar `raphita20/marielys-bienes-raices` desde Vercel.
2. Añadir las tres variables de `.env.example` en el entorno correspondiente.
3. Desplegar. Framework: Next.js. Configuración estándar, sin claves privilegiadas.
4. Agregar el dominio elegido en Vercel y configurar Site URL en Supabase Authentication.
5. Cada cambio enviado a la rama de producción genera un despliegue. Los cambios del catálogo se guardan directamente en Supabase y no necesitan nuevos commits.

### Dos tarjetas visibles en Vercel

- **marielys-bienes-raices:** web pública y aplicación real. Su botón Visit abre `https://marielys-bienes-raices.vercel.app`.
- **marielys-administracion:** acceso directo estático desde `admin-access/`. Su botón Visit redirige al panel real en `https://marielys-bienes-raices.vercel.app/admin`.

Ambos proyectos se conectan al mismo repositorio y a la rama `main`. El segundo usa `admin-access` como Root Directory; no duplica Supabase ni maneja credenciales. La autenticación sigue exclusivamente en el dominio original. La ruta `/admin/vista-previa` es una demostración opcional, no otro administrador ni un tercer proyecto.

Verificación del acceso directo: `npm run test:admin-access`. Más detalles en `admin-access/README.md`.

## Verificación antes del lanzamiento

- [ ] Sesión anónima puede leer publicados, pero no borradores.
- [ ] Sesión anónima no puede crear/editar/borrar inmuebles ni subir/borrar fotos.
- [ ] Una cuenta autenticada no propietaria tampoco puede modificar datos ni leer borradores.
- [ ] Propietaria puede crear borrador, subir fotos, ordenar, publicar, editar, ocultar y eliminar.
- [ ] Un inmueble publicado requiere al menos una foto.
- [ ] Subidas de más de 5 MB o tipos no permitidos se rechazan.
- [ ] WhatsApp apunta al número confirmado, y el mensaje identifica el inmueble.
- [ ] Probar móvil, navegación con teclado, errores de red y restauración de sesión.
- [ ] Confirmar ciudad, país, moneda, condiciones de alquiler y textos de la marca.
- [ ] Revisar aviso de privacidad aplicable al país y al contacto por WhatsApp antes de publicar.
- [ ] Configurar copias de seguridad y revisar costos/límites de Supabase y Vercel.

Las comprobaciones de integración con Supabase requieren un proyecto real configurado y no se deben dar por ejecutadas solo porque el frontend compile.
