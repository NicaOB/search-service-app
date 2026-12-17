This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Auth0: configuración local

1. En Auth0, crear una aplicación **Regular Web Application**.
2. Configurar **Allowed Callback URLs**: `http://localhost:3001/auth/callback` y **Allowed Logout URLs**: `http://localhost:3001`.
3. Crear una API con Identifier `https://search-service-api` y algoritmo **RS256**. Ese Identifier debe coincidir con `AUTH0_AUDIENCE` en ambos proyectos.
4. Copiar `.env.example` a `.env.local` y completar dominio, Client ID y Client Secret de la aplicación. Generar `AUTH0_SECRET` con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. Si se usa `offline_access`, activar **Allow Offline Access** en la API y habilitar el grant **Refresh Token** en la aplicación para renovar tokens.
6. Configurar y arrancar el backend en el puerto 3000. Arrancar este frontend con `npm run dev -- --port 3001`.

Al abrir `http://localhost:3001` sin sesión se muestra una bienvenida pública con el logo, una presentación del servicio y el botón Iniciar sesión. Ese botón abre `/auth/login?returnTo=%2F`; al completar Auth0, la misma ruta `/` muestra los sitios de la cuenta. Con una sesión activa se accede directamente al listado. El encabezado permite cerrar sesión con `/auth/logout`. El SDK administra `/auth/callback` y las cookies de sesión.

La portada es dinámica por petición y no consulta la API de sitios cuando no hay sesión. Las páginas de sitios, snapshots, cuenta y ayuda continúan protegidas: una visita directa sin sesión redirige al login conservando su destino. El proxy `/api/backend/*` mantiene su respuesta 401 sin sesión. Los archivos del logo y los recursos estáticos siguen disponibles para renderizar la bienvenida.

Para comprobar el flujo, abrir la raíz en una ventana privada: debe mostrar la bienvenida sin abrir Auth0 automáticamente. Presionar Iniciar sesión y completar el acceso: debe aparecer el listado propio. Al cerrar sesión debe volver la bienvenida. Visitar directamente `/sites/new` sin sesión debe solicitar login; acceder a `/api/backend/sites` sin sesión debe devolver 401.

Los componentes de servidor usan `src/lib/server-api.ts`. Los componentes cliente usan `src/lib/api.ts`, que llama a `/api/backend/*`: esa ruta agrega el token en el servidor, limita los destinos a sites/snapshots y verifica el origen en las mutaciones. Los tokens y secretos no se exponen al JavaScript del navegador. `API_URL` sustituye la antigua variable `NEXT_PUBLIC_API_URL`.

En producción configurar `APP_BASE_URL` y las URLs permitidas de Auth0 con el dominio HTTPS real. Mantener `API_URL` como dirección del backend. No subir `.env.local` al repositorio.

Cada usuario tiene un espacio personal identificado por su `sub` de Auth0. El backend asigna los sitios al usuario autenticado y restringe sitios, snapshots y documentos a su propietario, incluso al acceder por ID. El frontend no envía IDs de usuario para elegir el espacio. No se implementan espacios compartidos ni roles.

Los sitios anteriores a esta funcionalidad no tienen propietario y no aparecen hasta que se asignen explícitamente; ver la sección de espacios personales del README del backend.

Referencia: [SDK oficial Auth0 para Next.js](https://github.com/auth0/nextjs-auth0).

## Intervalo del crawler

En los formularios de creación y edición, `frequency` es un intervalo entre ejecuciones, no un horario diario ni una expresión cron. Se utiliza `HH:MM`, con al menos dos dígitos de horas y minutos de `00` a `59`: `00:15` indica 15 minutos, `02:30` indica 2 horas y 30 minutos y `25:00` indica 25 horas. Las horas pueden superar 23 y tener más de dos dígitos. `00:00` no es válido.

El frontend y el backend validan el mismo formato. El valor se conserva como texto; este ajuste no agrega la programación automática de ejecuciones ni modifica los registros existentes.

## Play/Stop del crawler

Cada sitio del listado tiene un botón con su estado actual: **Play · Activo** o **Stop · Detenido**. Al presionarlo se cambia al otro estado y se guarda mediante la API. Si ocurre un error, se muestra junto al botón sin cambiar el estado local.

Play habilita las ejecuciones programadas; Stop impide nuevas ejecuciones pero deja terminar una que ya esté trabajando. Los sitios nuevos y los anteriores sin configuración explícita comienzan habilitados. Al reactivar se conserva el calendario: si está vencido, el scheduler lo toma en la siguiente revisión por minuto. El botón no inicia inmediatamente una ejecución ni modifica su intervalo.

## Mi API Key

El encabezado de la sesión incluye **Mi API Key** (`/account/api-key`). La primera visita crea la clave propia de la cuenta; las siguientes muestran la misma clave completa, con botón para copiar. Cada usuario tiene una distinta. No se almacena en localStorage ni se puede seleccionar otro propietario.

**Rotar API Key** solicita confirmación antes de reemplazarla mediante `POST /account/api-key/rotate`. La anterior deja de autorizar nuevas búsquedas de todos sus clientes. La nueva queda visible para copiar y distribuir a quienes mantendrán el acceso. La petición incluye la clave mostrada como versión esperada; si otra pestaña ya la rotó, se informa el conflicto sin reemplazar la nueva. Actualizar clave mostrada permite recuperar el valor actual tras un error. Recargar la sección no rota claves. La rotación no cambia la clave interna de cifrado ni los datos de la cuenta.

El backend debe tener `API_KEY_ENCRYPTION_KEY` configurado según su README. El frontend usa su proxy autenticado para `GET/POST /account/api-key`, sin exponer esa clave de cifrado. Las operaciones de cuenta siguen usando Auth0. La aplicación externa consulta `GET /search?q=palabra1+palabra2` directamente en el backend con el header `Authorization: <API_KEY>`, sin Bearer. La búsqueda utiliza Elasticsearch y devuelve únicamente datos de la cuenta propietaria de la clave, sobre los últimos snapshots exitosos publicados. No hay interfaz de búsqueda en el frontend.

## Clientes y destinatarios

Clientes (`/account/clients`), accesible desde el menú de perfil, incluye un listado propio de la cuenta: nombre y apellido (`fullName`), teléfono como texto (`phone`) y correo (`email`). Permite agregar y quitar contactos mediante el proxy autenticado para `GET/POST /account/clients` y `DELETE /account/clients/:id`. Se conservan el control de origen para mutaciones y la autenticación Auth0. El listado muestra carga, errores, correos duplicados y confirmación de cada operación; quitar un registro no modifica los contactos de otra cuenta.

El listado solo administra contactos; todavía no hay envío de correos ni proveedor SMTP. Agregar o quitar contactos no concede ni revoca acceso de búsqueda; las API Keys siguen siendo el mecanismo de autorización.

## Rotación automática

Configuración (`/account/settings`) permite habilitar o deshabilitar la rotación automática y elegir mensual o anual. Consulta y guarda la política mediante `GET/PATCH /account/api-key/rotation-settings`, protegidos por Auth0 y el proxy con verificación de origen. Muestra la fecha de próxima y última rotación, cambios pendientes y errores recuperables. Al guardar una activación o frecuencia distinta, el plazo comienza en ese momento; guardar la misma frecuencia conserva el calendario. Rotar manualmente reinicia el plazo y desactivar conserva la clave vigente. La UI advierte que no se envían correos todavía y que la distribución de la nueva clave a los clientes es manual.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
