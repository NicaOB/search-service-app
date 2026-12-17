<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Observability

In production applications, observability is essential for understanding how your system behaves, detecting issues early, and maintaining reliable performance.

[NestJS Observe](https://observe.nestjs.com) automatically instruments your NestJS application, giving you deep visibility into your system with minimal setup:

- **Distributed tracing:** Follow requests across services and understand how they flow through your system.
- **Waterfall analysis:** Visualize request execution and identify slow operations, bottlenecks, and unexpected delays.
- **Performance analysis:** Analyze application performance in real time and quickly pinpoint areas that need optimization.
- **Metrics:** Track key application and infrastructure metrics to understand system health and performance trends.
- **Logging:** Centralize and correlate logs with traces and other telemetry to make debugging easier.
- **Error tracking:** Detect errors quickly and investigate their root causes with the surrounding context.
- **SLA monitoring:** Track service-level objectives and identify when your application is approaching or exceeding defined thresholds.
- **Alarms and alerts:** Set up alerts for critical errors, performance degradation, SLA violations, and other anomalies so your team can react quickly.

To add it to this project:

```bash
$ npm install @nestjs/observe
```

Then follow the [setup guide](https://docs.nestjs.com/observability/overview) - it takes a single import and an app key.

The free plan needs no payment details and covers 300,000 events a month. You can also browse the [live demo](https://www.observe-demo.nestjs.com/dashboard) first - the whole dashboard over a busy service's data, with nothing to install.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Auto-instrument your application with [NestJS Observe](https://observe.nestjs.com). Distributed tracing, metrics, and logging made easy. Error tracking and performance monitoring for your NestJS applications.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
# search-service
## Auth0

### Validación de entradas HTTP

`npm test` comprueba los diez endpoints con solicitudes HTTP contra Nest y servicios simulados, sin escribir en MongoDB. Verifica que cada servicio reciba los parámetros esperados y que todos los endpoints rechacen solicitudes sin token. Las pruebas del guard verifican además firma, emisor, audiencia y expiración de tokens.

- Todos los parámetros `id` y `siteId` deben ser ObjectId: 24 caracteres hexadecimales. Un formato incorrecto devuelve 400.
- `POST /sites` requiere `name`, `rootUrl` con protocolo HTTP/HTTPS, `maxDepth` entero mayor o igual a 1, `frequency` como intervalo HH:MM mayor a cero y `documentExtractor`. El intervalo requiere al menos dos dígitos de horas (pueden superar 23) y dos dígitos de minutos de 00 a 59. Ejemplos: `00:15`, `02:30`, `25:00`, `100:30`. `00:00` y las expresiones cron se rechazan. `PATCH` aplica la misma validación si se envía `frequency`. `pageResolver` es opcional. Los campos de texto obligatorios no aceptan solo espacios.
- `PATCH /sites/:id` permite actualizar parcialmente esos campos; los obligatorios no aceptan `null`. Los campos desconocidos en los DTO devuelven 400.
- `GET /snapshots/:id/documents` admite `page` entero positivo (por defecto 1) y `limit` entero entre 1 y 100 (por defecto 25). Rechaza valores inválidos en vez de truncarlos con `parseInt`.

Estas pruebas verifican el contrato HTTP y el paso de valores a los servicios. No verifican persistencia contra MongoDB ni un login real en Auth0.

Copiar `.env.example` a `.env` (o incorporar sus variables al archivo existente sin sobrescribir la conexión MongoDB). Configurar `AUTH0_DOMAIN` con el dominio del tenant y `AUTH0_AUDIENCE` con el Identifier de la API creada en Auth0, por ejemplo `https://search-service-api`. La API debe usar **RS256**. El backend no necesita Client Secret.

Arrancar con `npm run start:dev` en el puerto 3000. El frontend usa el puerto 3001; `FRONTEND_URL` configura su origen permitido por CORS.

Un guard global protege todos los controladores, incluido `GET /`. Exige `Authorization: Bearer <access_token>` y verifica firma con JWKS del tenant, algoritmo RS256, emisor, audiencia y claims obligatorios `exp`, `iat`, `sub`. Los tokens inválidos, expirados o ausentes reciben 401. Una configuración faltante impide iniciar la aplicación.

Swagger sigue disponible en `/api/docs`; usar **Authorize** para cargar un access token de esta API. Los procesos externos que llamen a los controladores también necesitan obtener y enviar un token válido para la misma audiencia. No usar un ID token.

Cada usuario tiene un espacio personal. Las pruebas de tokens y aislamiento se ejecutan con `npm test`, sin credenciales ni conexión a Auth0.

### Espacios personales y registros anteriores

Cada sitio tiene un `ownerId` obligatorio, indexado e inmutable que se obtiene del claim `sub` del JWT verificado por Auth0. No se acepta `ownerId` en los DTO de creación o edición. Listar, consultar, actualizar y eliminar sitios filtra por ese propietario. Los recursos ajenos devuelven 404, igual que los inexistentes.

Los snapshots y documentos heredan el espacio de su sitio. Cada consulta de snapshots, paginación de documentos y creación de demos comprueba primero la propiedad del sitio. No se duplican propietarios en los documentos de crawling: los procesos que escriben snapshots/documentos deben conservar el `siteId` correcto. El borrado lógico conserva el sitio, snapshots y documentos, pero impide acceder a ellos desde la API de la cuenta.

Los sitios ya guardados sin `ownerId` quedan ocultos para todos, sin borrarse ni asignarse automáticamente al primer usuario que ingrese. Para recuperarlos, un administrador debe decidir el propietario y asignar cada sitio desde MongoDB usando el User ID exacto de Auth0 (`sub`, por ejemplo `auth0|...`, no el email). Ejemplo en mongosh, reemplazando ambos valores antes de ejecutar:

```javascript
db.sites.updateOne(
  { _id: ObjectId('ID_DEL_SITIO'), ownerId: { $exists: false } },
  { $set: { ownerId: 'SUB_DEL_USUARIO_AUTH0' } }
)
```

Sus snapshots y documentos quedan accesibles al mismo propietario por la relación `siteId`, sin migrarlos individualmente. Esta asignación administrativa no se ejecuta como parte del arranque de la aplicación. No hay espacios compartidos ni un endpoint público para transferir propiedad.

`src/workspace.spec.ts` comprueba por HTTP dos usuarios con JWT firmados, servicios reales y persistencia simulada en memoria: listados, creación con propietario, edición/borrado, aislamiento de snapshots/documentos, rechazo de suplantación y ocultamiento de datos anteriores sin propietario. No sustituye una prueba contra MongoDB real.

Ver la configuración de aplicación y callbacks en el [README del frontend](../search-service-frontend/README.md). Referencia de validación JWT: [jose](https://github.com/panva/jose).


## Calendario de sitios: preparación del scheduler (paso 1)

`frequencyToMilliseconds(frequency)` convierte el intervalo `HH:mm` a milisegundos. Por ejemplo: `00:05` → `300000`, `02:30` → `9000000`, `24:00` → `86400000` y `48:00` → `172800000`. Se rechazan intervalos nulos, formatos inválidos, desbordamientos numéricos y duraciones que impidan construir una fecha válida. `calculateNextExecution(frequency, from)` suma la duración a una fecha explícita, sin calcular desde medianoche. Los cálculos usan instantes absolutos; las fechas se serializan en UTC.

El sitio incorpora estos campos administrados por el backend:

| Campo | Al crear el sitio | Al modificar su frecuencia |
| --- | --- | --- |
| `lastExecution` | `null`: todavía no comenzó ninguna ejecución | Se conserva |
| `nextExecution` | Momento de creación + intervalo | Momento de modificación + nuevo intervalo |
| `isRunning` | `false` | Se conserva, incluso si está ejecutándose |

Reenviar la misma frecuencia no reprograma el sitio, incluso si se editan otros campos. Si se omite `frequency`, el calendario tampoco cambia. El cambio de frecuencia y su nueva fecha se guardan juntos en una actualización de MongoDB que verifica propietario y frecuencia previa. Si otra edición cambia la frecuencia en el medio, devuelve 409 para reintentar; sitios ajenos o inexistentes siguen devolviendo 404. Los campos de ejecución no se admiten en los DTO públicos (400).

El esquema incluye un índice compuesto `{ isEnabled: 1, isRunning: 1, nextExecution: 1 }` para la búsqueda de sitios pendientes. No se inicializan registros anteriores de forma masiva: su preparación y recuperación quedan para una etapa posterior. `nextExecution` es opcional en el esquema para permitir esa transición; las nuevas altas por `SitesService` siempre lo calculan.

Para verificar el calendario, crear un sitio desde la aplicación o Swagger y comprobar en la respuesta las tres propiedades anteriores. Cambiar su frecuencia y verificar la nueva fecha; editar solo el nombre o reenviar la misma frecuencia debe conservarla. El paso 1 prepara las fechas; la ejecución automática se incorpora en el paso 4, documentado más abajo.

Pruebas específicas, desde el backend:

```bash
npm test -- src/common/frequency.spec.ts src/sites/sites.service.spec.ts src/endpoints.spec.ts
```

Las pruebas cubren conversión, límites, cambios de día, creación/reprogramación, conservación del bloqueo y última ejecución, conflictos y rechazo de campos internos. La persistencia se simula y el esquema se verifica sin conexión a MongoDB.

## Crawler: descarga de HTML (primera etapa)

`CrawlerService.downloadHtml(url: string): Promise<string>` descarga una URL HTTP/HTTPS y devuelve su contenido como texto HTML mediante `fetch` nativo de Node.js, sin dependencias adicionales. `CrawlerModule` registra y exporta el servicio y está importado en `AppModule`. Para inyectarlo desde otro módulo, ese módulo debe importar `CrawlerModule`.

```typescript
const html = await crawlerService.downloadHtml('https://example.com');
```

El timeout es de **5 segundos** para la solicitud y la lectura completa del cuerpo, usando `AbortSignal.timeout(5000)`. Las URLs inválidas o con protocolos distintos de HTTP/HTTPS generan `BadRequestException` (400); respuestas HTTP no exitosas y errores de conexión/lectura generan `BadGatewayException` (502); el timeout genera `GatewayTimeoutException` (504). Los códigos son los que Nest usaría si el error se propagara desde un controlador; esta etapa no agrega endpoints. Las redirecciones HTTP siguen el comportamiento predeterminado de `fetch`.

Para verificar desde la carpeta del backend:

```bash
npm test -- src/crawler/crawler.service.spec.ts
npm run build
npm run lint
```

Las pruebas simulan `fetch` y verifican descarga exitosa, URLs inválidas, errores HTTP, errores de conexión/lectura y timeout tanto al esperar los encabezados como al leer el cuerpo. No requieren conexión a Internet, MongoDB ni Auth0.

La descarga no ejecuta JavaScript de la página ni Script Extractor/Page Resolver, no recorre enlaces ni programa tareas, y no guarda snapshots.

## Crawler: análisis del título con Cheerio

`CrawlerService.extractTitle(html: string): string` recibe el HTML ya descargado y devuelve el texto del primer elemento `<title>`, sin espacios al comienzo o al final. Si falta el título o está vacío, devuelve `''`. Cheerio interpreta las entidades HTML, por ejemplo `&amp;` como `&`. Este método no hace solicitudes HTTP.

```typescript
const html = await crawlerService.downloadHtml('https://example.com');
const title = crawlerService.extractTitle(html);
```

Para probar el flujo con una página real, desde la carpeta del backend:

```powershell
npm run build
node --input-type=module -e "import { CrawlerService } from './dist/crawler/crawler.service.js'; const crawler = new CrawlerService(); const html = await crawler.downloadHtml('https://example.com'); console.log(crawler.extractTitle(html));"
```

No requiere levantar el backend ni conectar MongoDB/Auth0. Las pruebas automatizadas del mismo archivo `src/crawler/crawler.service.spec.ts` incluyen títulos ausentes, vacíos, múltiples, entidades HTML y el flujo de descarga seguida de análisis con HTTP simulado.

Cheerio analiza el HTML recibido sin ejecutar JavaScript de la página. La extracción fija del título sigue disponible junto al ejecutor configurable descrito a continuación. Referencia: [carga de HTML con Cheerio](https://cheerio.js.org/docs/basics/loading/).

## Crawler: ejecución del Script Extractor

`CrawlerService.extractDocuments(html, url, script)` ejecuta el código de un administrador de confianza mediante `ScriptExtractorService` y devuelve `Record<string, unknown>[]`. El script debe definir una función **sincrónica** `extract(request, response)`:

```javascript
function extract(request, response) {
  return [{
    title: $('title').first().text().trim(),
    url: request.url,
    htmlLength: response.body.length
  }];
}
```

El contexto proporciona `$` de Cheerio, `request.url` y `response.body` (HTML completo). La función debe devolver un array de objetos de datos serializables como JSON; `[]` es válido. No se admiten Promises. Se utiliza serialización JSON para devolver datos independientes del contexto: referencias circulares y BigInt generan errores; las propiedades `undefined` o funciones se omiten según las reglas de JSON.

La inicialización del script, su llamada, la validación y la serialización tienen un límite conjunto de **1 segundo**. Un timeout genera `GatewayTimeoutException` (504); errores de sintaxis, ejecución o contrato generan `BadRequestException` (400). El límite no incluye cargar el HTML con Cheerio ni compilar el script. Cada ejecución usa un contexto y un DOM nuevos.

Uso desde un servicio que tenga inyectado `CrawlerService`:

```typescript
const html = await crawlerService.downloadHtml(site.rootUrl);
const documents = crawlerService.extractDocuments(html, site.rootUrl, site.documentExtractor);
```

Para probar el ejecutor sin Internet ni base de datos:

```bash
npm test -- src/crawler/script-extractor.service.spec.ts
```

El módulo registra ambos servicios. Esta etapa no añade endpoints, consulta automática de sitios, persistencia de documentos, Page Resolver ni navegación de enlaces.

**Solo código de administradores de confianza:** `node:vm` no es una barrera de seguridad para código malicioso. No se exponen directamente `process`, `require`, `fetch` ni timers, pero esto no garantiza aislamiento de red/archivos/secretos, memoria ni protección del proceso ante código hostil. El timeout interrumpe la ejecución controlada por el VM; no es una cuota de recursos del proceso. Este ejecutor no incorpora autorización de roles: cualquier futura integración deberá comprobar quién puede configurar y ejecutar scripts. Ver [documentación de node:vm](https://nodejs.org/api/vm.html).

## Crawler: ejecución con persistencia (paso 2)

`CrawlExecutionService.crawlSite(siteId, ownerId)`, exportado por `CrawlExecutionModule`, ejecuta una única página de un sitio registrado:

1. Comprueba que el sitio pertenezca a `ownerId` usando `SitesService`.
2. Crea un snapshot `RUNNING` con fecha de inicio y contadores en cero.
3. Descarga `rootUrl` y ejecuta el `documentExtractor` guardado.
4. Guarda cada objeto devuelto en `ExtractedDocument.data`, completo y sin mezclarlo con los campos de vinculación. El `url` del documento es la URL raíz descargada; una propiedad `url` devuelta por el script permanece dentro de `data`.
5. Finaliza el snapshot como `COMPLETED`, con fecha final y contadores. Un array vacío también completa correctamente.

Si falla la descarga, extracción o persistencia, intenta finalizar el snapshot como `FAILED`, registra `errorMessage`, fecha final y contadores, escribe el error en el logger y propaga el fallo al llamador. `pagesVisited` vale 1 una vez descargado el HTML, incluso si falla la extracción. `documentsExtracted` cuenta los documentos guardados correctamente. Las inserciones son individuales: si falla una posterior, se conservan los resultados parciales y el snapshot queda fallido; no hay transacción ni rollback. Si MongoDB no permite actualizar el fallo, se registra también ese error y el snapshot podría permanecer `RUNNING`, pendiente de la recuperación de una etapa posterior. Si no puede crearse el snapshot inicial, no se inicia la descarga.

La ejecución utiliza la reserva atómica del paso 3 y el scheduler del paso 4, descritos más abajo. No se agregan endpoints. La navegación y profundidad se describen en la sección Page Resolver.

Pruebas automatizadas (HTTP y persistencia simulados, servicios reales):

```bash
npm test -- src/crawler/crawl-execution.service.spec.ts
```

Prueba manual con una página real y MongoDB, desde **Bash** en la carpeta del backend. Configurar antes `.env`, crear un sitio con un extractor válido y reemplazar ambos identificadores. Esta prueba **escribe** snapshots y documentos en la base configurada; ejecutarla solo con scripts de confianza. No requiere levantar el servidor HTTP:

```bash
npm run build
node --input-type=module <<'JS'
import { NestFactory } from '@nestjs/core';
import { AppModule } from './dist/app.module.js';
import { CrawlExecutionService } from './dist/crawler/crawl-execution.service.js';

const app = await NestFactory.createApplicationContext(AppModule);
try {
  const execution = app.get(CrawlExecutionService);
  const snapshot = await execution.crawlSite('ID_DEL_SITIO', 'SUB_AUTH0_DEL_PROPIETARIO');
  console.log({ id: String(snapshot._id), status: snapshot.status,
    pagesVisited: snapshot.pagesVisited, documentsExtracted: snapshot.documentsExtracted });
} finally {
  await app.close();
}
JS
```

El contexto utiliza la configuración MongoDB y Auth0 existente. Luego se pueden consultar los resultados con el usuario propietario en **Ver Snapshots**, recargando la página, o mediante los endpoints GET existentes. Un error se propaga en la terminal; si pudo registrarse, el snapshot mostrará `FAILED`.

## Reserva atómica de ejecuciones (paso 3)

`SitesService.reserveExecution(siteId, ownerId, onlyIfDue)` comprueba el propietario y calcula la próxima fecha usando la frecuencia actual. Un único `findOneAndUpdate`, sin upsert, vuelve a comprobar ID, propietario, `isRunning != true` y frecuencia leída, y guarda juntos `isRunning = true`, `lastExecution = inicio` y `nextExecution = inicio + intervalo`. Devuelve el sitio actualizado y el instante reservado. La lectura previa no concede el bloqueo: solo se ejecuta el crawler si la escritura devuelve un sitio. Una frecuencia modificada entre lectura y escritura hace que ese intento no obtenga la reserva.

`CrawlExecutionService.crawlSite(siteId, ownerId)` conserva el uso manual: puede iniciar antes de `nextExecution`, pero siempre exige que el sitio esté libre. El scheduler utiliza `crawlSite(siteId, ownerId, true)`, que agrega `nextExecution <= inicio` al mismo filtro atómico. Si no puede reservar, lanza `ConflictException` (409), sin crear snapshot, descargar ni liberar bloqueos ajenos. Un sitio inexistente o ajeno sigue devolviendo 404. Los registros anteriores sin `isRunning` pueden reservarse manualmente; sin `nextExecution`, no resultan elegibles en el modo programado.

El snapshot recibe la misma fecha de inicio que `lastExecution`. Un sitio atrasado se reprograma desde ese inicio real, no desde su fecha vencida ni desde medianoche. Por ejemplo: `02:30`, inicio a las 14:00 → próxima fecha a las 16:30.

La liberación está en un `finally`, incluso si falla crear el snapshot. `releaseExecution` actualiza únicamente `isRunning = false`, verificando ID, propietario y fecha de inicio de la reserva. No modifica el calendario ni libera una reserva con una fecha de inicio diferente. Cambiar la frecuencia durante un trabajo conserva la nueva programación al finalizar.

Los trabajos de sitios diferentes no comparten un bloqueo global. Mientras un sitio siga trabajando no puede reservarse de nuevo, aunque su próxima fecha ya haya pasado. Al finalizar podrá reservarse en la próxima revisión del scheduler si sigue pendiente.

Si falla la liberación por un problema de MongoDB, se registra el error: se conserva el fallo original del crawler o se informa el de liberación si el trabajo había completado. En este último caso el snapshot puede estar `COMPLETED` aunque el llamador reciba un error. Una caída del proceso o de MongoDB puede dejar `isRunning = true`; **la recuperación al reiniciar corresponde al paso 5 y aún no está implementada**. No se agregaron leases ni soluciones distribuidas.

Pruebas específicas:

```bash
npm test -- src/crawler/crawl-execution.service.spec.ts
```

Incluyen dos intentos simultáneos (solo uno descarga y crea snapshot), reserva solo si está pendiente, calendario desde el inicio real, cambio de frecuencia, liberación tras errores y preservación del error original. Se utilizan servicios reales con persistencia simulada; no se ejecutó una prueba concurrente contra MongoDB real. La prueba manual del paso 2 sigue disponible y ahora actualiza también el calendario y el bloqueo del sitio.

## Scheduler automático (paso 4)

`SchedulerModule` incorpora una única tarea `crawler-scheduler`, registrada con `@nestjs/schedule` en `AppModule` mediante una sola llamada a `ScheduleModule.forRoot()`. Verifica los sitios al comienzo de cada minuto, sin ejecutar una revisión inmediata al arrancar. La tarea consulta MongoDB a través de `SitesService.findDueForExecution(ahora)`:

- `isRunning = false`.
- `isEnabled != false` (Play, incluyendo sitios anteriores sin ese campo).
- `nextExecution <= ahora`.
- `ownerId` de tipo string y no vacío/compuesto solo por espacios.

La consulta proyecta únicamente ID y propietario. Por cada resultado invoca `crawlSite(siteId, ownerId, true)`; la consulta no concede un bloqueo, sino que la reserva atómica vuelve a comprobar disponibilidad, frecuencia y fecha antes de ejecutar. Un sitio eliminado o que dejó de estar disponible se omite. Los errores de consulta o ejecución se registran y no interrumpen futuras verificaciones.

La verificación espera la consulta, pero no la finalización del lote de crawlers. Los sitios trabajan de forma independiente y el servicio mantiene las tareas activas en memoria para no lanzar intentos repetidos del mismo sitio mientras terminan. `waitForCompletion` evita verificaciones cron superpuestas. La reserva de MongoDB sigue siendo la protección de cada ejecución. La extracción sincrónica conserva su límite actual; no se incorporan workers ni colas.

El calendario se mantiene por sitio: `frequency` sigue siendo duración, nunca una expresión cron. La revisión puede iniciar un trabajo hasta aproximadamente un minuto después de su fecha programada. Un trabajo fallido conserva su próxima fecha y vuelve a intentarse cuando esté vencida. Si tarda más que su intervalo, no se inicia otra copia; al liberarse, la siguiente revisión puede ejecutarlo si continúa vencido.

### Probar desde la aplicación

1. Configurar MongoDB/Auth0 como en las secciones anteriores y arrancar el backend con `npm run start:dev`.
2. Arrancar el frontend en el puerto 3001 e iniciar sesión.
3. Crear un sitio nuevo con URL `https://example.com`, frecuencia `00:01` y un extractor válido, por ejemplo `function extract(request) { return [{ title: $('title').text(), url: request.url }]; }`. Page Resolver puede quedar vacío.
4. Esperar al menos el intervalo más la próxima revisión por minuto (aproximadamente entre uno y dos minutos desde la creación).
5. Recargar **Ver Snapshots**: debe aparecer la ejecución automática. Verificar en `sites` las fechas actualizadas y `isRunning = false` tras finalizar. Los logs indican el sitio completado o el fallo.
6. Para probar el fallo, guardar un extractor que lance un error y esperar al siguiente intervalo. Debe registrarse `FAILED`, liberarse el sitio y seguir funcionando los demás sitios.

No hace falta ejecutar el comando manual de `crawlSite`. Las ejecuciones escriben snapshots/documentos en la base configurada. El scheduler se activa también al crear un contexto completo de `AppModule` sin servidor HTTP; tenerlo en cuenta al usar el ejemplo manual anterior. Todos los scripts configurados deben ser de administradores de confianza, como establece el contrato del ejecutor.

La inicialización de registros anteriores y recuperación tras una caída siguen pendientes del **paso 5**: sitios sin `nextExecution`, sin `isRunning` persistido o bloqueados en `true` no se seleccionan. No se desbloquean automáticamente al arrancar. Al cerrar explícitamente el contexto Nest con `app.close()`, el servicio deja de admitir trabajos y espera los iniciados; esto no recupera caídas abruptas ni agrega manejo de señales del sistema.

Pruebas sin MongoDB ni Internet:

```bash
npm test -- src/scheduler/scheduler.service.spec.ts src/sites/sites.service.spec.ts
npm run build
npm run lint
```

Incluyen el registro de una única tarea y disparo por minuto con reloj simulado, consulta de pendientes, aislamiento entre propietarios, trabajos lentos, errores independientes, conflictos y cierre del contexto. Las pruebas del scheduler simulan servicios de persistencia/ejecución; las pruebas existentes del crawler verifican la reserva y persistencia simuladas. No se validó una ejecución automática contra MongoDB y una web reales.

## Play/Stop por sitio

Cada sitio tiene `isEnabled`, independiente de `isRunning`: **Play** (`true`) habilita las ejecuciones y **Stop** (`false`) impide iniciar nuevas. Los sitios nuevos comienzan en Play. Los sitios anteriores sin el campo también se consideran habilitados, sin una migración masiva.

El propietario puede cambiarlo mediante el endpoint existente `PATCH /sites/:id` con `{ "isEnabled": false }` o `{ "isEnabled": true }`. Solo se aceptan booleanos; strings como `"false"`, `null` y números devuelven 400. El filtro por propietario sigue vigente (404 para sitios ajenos). La creación mantiene el valor predeterminado; no agrega un endpoint de alternancia ni se cambia el estado mediante GET.

La consulta del scheduler y la reserva atómica exigen `isEnabled != false`. Así, incluso si el sitio se detiene después de consultar los pendientes, no puede obtener una nueva reserva. También se bloquea `crawlSite` manual mientras esté en Stop.

Stop no cancela un trabajo que ya obtuvo su reserva: deja terminar su descarga, extracción y guardado, conservando el estado detenido al liberar `isRunning`. Play/Stop no modifica `lastExecution`, `nextExecution` ni `frequency`. Al volver a Play, si la próxima fecha venció, el sitio podrá ejecutarse en la siguiente revisión por minuto; si no venció, mantiene su fecha. Play indica habilitación, no que haya un crawling en curso.

Para probar: usar el botón del listado del frontend, pasar un sitio a Stop y verificar que no aparezcan nuevos snapshots tras vencer su fecha (salvo el trabajo que ya estuviera en curso). Recargar y comprobar que conserva Stop. Volver a Play y esperar la próxima revisión si quedó vencido. Las pruebas automatizadas verifican persistencia del estado, aislamiento por usuario, tipos inválidos, Stop entre lectura/reserva, trabajo activo y reactivación con fecha vencida; la base y HTTP se simulan.

## API Key visible por cuenta (preparación de búsqueda)

Cada cuenta Auth0 tiene una única API Key activa, asociada a su `sub`. No depende de la cantidad de sitios ni de aplicaciones externas. Se genera automáticamente en la primera visita a **Mi API Key** y se muestra completa y copiable en cada visita posterior. No se generan claves diferentes por cliente ni se reemplaza la existente al recargar: solo cambia al confirmar una rotación. Las cuentas anteriores se aprovisionan de la misma manera, sin una migración masiva.

### Configuración

Configurar `API_KEY_ENCRYPTION_KEY` en el `.env` del backend con 32 bytes aleatorios expresados como 64 caracteres hexadecimales. Para generar el valor en otro entorno:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Mantener este valor estable y respaldarlo fuera del repositorio: permite recuperar las claves ya emitidas. No se deriva de Auth0 ni debe configurarse en el frontend. Si falta o es inválido, las operaciones que requieren cifrado devuelven 503 sin reemplazar las claves existentes; el resto de la aplicación puede iniciar. Cambiarlo sin migrar los registros impide mostrar las claves anteriores.

### Endpoints de cuenta

Todos requieren el **Bearer access token de Auth0** del usuario; no aceptan una API Key como credencial de administración:

- `GET /account/api-key`: devuelve `{ "apiKey": "ss_..." }`, o `{ "apiKey": null }` si aún no fue generada. No crea registros.
- `POST /account/api-key`: crea la clave si no existe o devuelve la actual, con status 200. No necesita body. El propietario se obtiene exclusivamente del JWT; parámetros/body no permiten elegir otra cuenta.
- `POST /account/api-key/rotate`: recibe `{ "currentApiKey": "ss_..." }` y devuelve la nueva clave con status 200. La clave actual solo identifica la versión que se reemplazará; la autorización sigue siendo el JWT de Auth0. El DTO exige el formato válido y rechaza campos adicionales, incluido `ownerId`.

Las respuestas usan `Cache-Control: no-store`. El frontend permite estos endpoints en su proxy autenticado, manteniendo la comprobación de origen para POST. La UI no guarda claves en localStorage. El cifrado usa AES-256-GCM con IV aleatorio y el propietario como dato autenticado; la colección `accountapikeys` almacena ciphertext, IV, tag y hash SHA-256, nunca la clave original. Índices únicos sobre propietario y hash protegen la unicidad; la generación concurrente devuelve la misma clave. Los campos sensibles están excluidos por defecto de las consultas Mongoose.

### Validación de búsquedas

`AccountApiKeyService.validate(apiKey)` valida el formato y el hash y devuelve el `ownerId` correspondiente, sin descifrar. `ApiKeyGuard` está preparado para leer el header exacto `Authorization: ss_...` (sin `Bearer`) y colocar el propietario en `request.searchOwnerId`. La clave ausente, desconocida o mal formada devuelve 401. La API Key no concede acceso a sitios, snapshots ni a la visualización de otra clave.

`GET /search` utiliza `@ApiKeyAuth()`, que aplica el guard de API Key y marca únicamente ese método para omitir la validación JWT del guard global. No se vuelve público el endpoint: la clave sigue siendo obligatoria. Los endpoints de administración conservan Auth0. La búsqueda filtra obligatoriamente por `searchOwnerId` y por los sitios actuales de esa cuenta.

La rotación reemplaza hash, ciphertext, IV y tag en una sola actualización de MongoDB, filtrando por propietario y hash de la clave actual, sin upsert ni cambio de propietario. Si esa clave ya cambió o no existe, devuelve 409 sin reemplazarla: dos rotaciones concurrentes desde la misma versión tienen un único ganador. La nueva clave queda visible y copiable; consultar o recargar no vuelve a rotarla. Un problema de conexión se puede resolver consultando la clave actual en lugar de repetir automáticamente una rotación.

La anterior deja de autorizar nuevas búsquedas: se valida el hash contra MongoDB en cada solicitud, sin lista de claves antiguas ni período de convivencia. Una solicitud que ya se había autorizado puede finalizar. Mantener una sola clave por cuenta implica revocar a todos los clientes que compartían la anterior; el titular debe distribuir la nueva únicamente a quienes conservarán acceso. No se incorporan facturación ni comprobaciones de pago. La rotación automática se describe más abajo. La clave interna `API_KEY_ENCRYPTION_KEY`, el resto de las cuentas, los sitios, snapshots e índices no se modifican.

Para comprobar: iniciar sesión, abrir **Mi API Key**, copiarla y volver a ingresar: debe conservarse. Confirmar Rotar API Key y verificar que `/search` responde 401 con la anterior y admite la nueva. GET y POST de consulta deben seguir mostrando esa nueva clave. Con otra cuenta debe mantenerse su propia clave. En MongoDB se deben ver los campos cifrados, sin el texto original.

Pruebas automatizadas (cifrado y guards reales, MongoDB/JWKS simulados):

```bash
npm test -- src/account-api-key/account-api-key.spec.ts
npm run build
npm run lint
```

Se cubren autenticación, aislamiento, consultas repetidas y concurrentes, hash, cifrado alterado, configuración faltante y rechazo del uso de la API Key para administrar la cuenta. No se verificó la generación contra MongoDB real.

## Elasticsearch local: infraestructura

Esta sección describe el servicio local. NestJS dispone de conexión, indexación y el endpoint `/search`, documentados más abajo. MongoDB conserva los documentos originales y el historial.

### Requisitos y configuración

- Docker Desktop iniciado, utilizando contenedores Linux. Elastic recomienda al menos 4 GB asignados a Docker Desktop para su ejemplo local; este contenedor tiene un límite de 1 GB.
- Puerto `127.0.0.1:9200` disponible y espacio para descargar la imagen y guardar índices.
- Variables `ELASTICSEARCH_NODE`, `ELASTICSEARCH_USERNAME` y `ELASTICSEARCH_PASSWORD` en `.env`, tomando `.env.example` como referencia. La contraseña se genera con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` si se prepara otro entorno. No se sube `.env` al repositorio.

`compose.yaml` fija Elasticsearch **9.6.0**, un único nodo y el volumen Docker `elasticsearch-data` dentro del proyecto `search-service-local`. El volumen se monta en `/usr/share/elasticsearch/data`. El puerto se publica únicamente en la interfaz local; no se publica el puerto de transporte 9300. Se utiliza el usuario interno `elastic` y la contraseña de `.env`. Estas credenciales son distintas de las API Keys de las cuentas de Search Service.

HTTP sin TLS se habilita solamente para este entorno local. La autenticación permanece habilitada. Esta configuración no debe usarse para exponer Elasticsearch a una red pública ni para producción. Kibana no es necesario para esta etapa.

### Arrancar y comprobar

Desde `search-service-backend`:

```bash
docker compose config --quiet
docker compose up -d --wait --wait-timeout 180 elasticsearch
docker compose ps
```

La primera ejecución descarga la imagen. El servicio debe mostrar `healthy`; su healthcheck consulta el estado del clúster autenticándose dentro del contenedor y acepta `yellow` o `green` (un nodo puede quedar `yellow` si algún índice tiene réplicas).

En Windows, tanto desde Bash como desde PowerShell:

```bash
curl.exe --user elastic http://127.0.0.1:9200
```

Ingresar cuando se solicite la contraseña configurada en `ELASTICSEARCH_PASSWORD`. La respuesta debe incluir `cluster_name: search-service-local` y la versión. Sin credenciales devuelve 401. También se puede consultar `http://127.0.0.1:9200/_cluster/health` usando las mismas credenciales. No es una página de administración visual.

Para consultar logs o detener/reanudar el servicio:

```bash
docker compose logs --tail=50 elasticsearch
docker compose stop elasticsearch
docker compose start elasticsearch
```

`docker compose down` elimina el contenedor y su red, pero conserva el volumen; `docker compose up -d --wait elasticsearch` lo recrea reutilizando los datos. **No usar `docker compose down -v` si se quieren conservar los índices**, porque elimina el volumen. Mantener también la contraseña original: cambiar `.env` no cambia la contraseña del usuario almacenada en un volumen existente.

Verificación realizada en el entorno local: configuración Compose válida, contenedor `healthy`, respuesta 401 sin credenciales y 200 autenticado. Se creó un índice temporal con un documento, se recreó el contenedor conservando el volumen y se comprobó que el documento seguía disponible. Luego se eliminó únicamente ese índice temporal. El clúster terminó con un nodo y estado `green`.

La conexión NestJS se describe a continuación. Referencias de infraestructura: [Elasticsearch de un nodo en Docker](https://www.elastic.co/docs/deploy-manage/deploy/self-managed/install-elasticsearch-docker-basic) y [configuración Docker](https://www.elastic.co/docs/deploy-manage/deploy/self-managed/install-elasticsearch-docker-configure).

## Conexión interna NestJS → Elasticsearch

`ElasticsearchModule`, importado por `AppModule`, exporta `ElasticsearchService`. Utiliza el cliente oficial `@elastic/elasticsearch` 9.x, compatible con el servicio local 9.6.0. Las variables existentes `ELASTICSEARCH_NODE`, `ELASTICSEARCH_USERNAME` y `ELASTICSEARCH_PASSWORD` configuran el cliente; no se utilizan las API Keys de las cuentas para esta conexión.

- `checkConnection()` consulta la información del servidor y devuelve `{ clusterName, version }`.
- `getClient()` crea una sola instancia y la reutiliza, para las operaciones de indexación/búsqueda de las siguientes etapas. El módulo consumidor deberá importar `ElasticsearchModule`.
- Al inicializar el módulo, se comprueba la conexión y se registra solo el nombre del clúster y su versión. Si falta configuración o el servicio no responde, se registra una advertencia y el backend puede continuar con MongoDB y el crawler.
- El cliente utiliza timeout de 5 segundos y cero reintentos automáticos. Los fallos de `checkConnection()` generan `ServiceUnavailableException` (503) sin exponer errores de transporte o credenciales. No se agrega un endpoint HTTP de salud.
- Al cerrar explícitamente el contexto de Nest con `app.close()`, se libera el cliente en `onApplicationShutdown`. No se modifica el manejo de señales ni la recuperación del scheduler.

Para probar, con Docker Desktop iniciado, desde la carpeta del backend:

```bash
docker compose up -d --wait elasticsearch
npm run check:elasticsearch
```

El segundo comando compila el backend y ejecuta `scripts/check-elasticsearch.mjs`, que carga `.env` y verifica únicamente Elasticsearch. No requiere MongoDB ni Auth0, no inicia el scheduler, no crea índices y no escribe documentos. Una conexión correcta muestra:

```text
Elasticsearch conectado: search-service-local (versión 9.6.0).
```

Si falla, muestra un mensaje sin credenciales y termina con código distinto de cero. Tras iniciar Elasticsearch o corregir las variables, puede repetirse el comando. El backend completo (`npm run start:dev`) realiza la misma comprobación al arrancar, además de iniciar sus otros servicios.

Verificación realizada: conexión autenticada con el cliente oficial contra el contenedor local. Las pruebas automatizadas de configuración, reutilización, inicio/cierre y errores de red/autenticación utilizan un cliente simulado:

```bash
npm test -- src/elasticsearch/elasticsearch.service.spec.ts
npm run lint
```

El módulo de conexión es reutilizado por la indexación y la búsqueda descritas a continuación.

Referencia: [cliente oficial JavaScript de Elasticsearch](https://www.elastic.co/docs/reference/elasticsearch/clients/javascript/connecting).

## Indexación del último snapshot exitoso

Después de finalizar un snapshot como `COMPLETED` en MongoDB, `CrawlExecutionService` invoca `SnapshotIndexService.indexLatestSuccessful(siteId, ownerId)`. Se conserva la reserva del sitio hasta terminar ese intento. `SnapshotIndexModule` reutiliza `SnapshotsModule` y `ElasticsearchModule`, sin nuevas dependencias ni endpoints.

La selección comprueba el propietario y filtra snapshots `COMPLETED` del sitio, ordenados por `startedAt` descendente e ID como desempate. Las ejecuciones fallidas no se indexan ni reemplazan resultados publicados. Los documentos se recuperan filtrando tanto `siteId` como `snapshotId`, sin la paginación de la UI. MongoDB sigue conservando el historial.

### Datos indexados y publicación

Cada documento de Elasticsearch incluye `ownerId`, `siteId`, `snapshotId`, `documentId`, `url`, el objeto original completo en `data` y un campo `searchText`. Este último reúne los valores de `data`, incluidos objetos/arreglos anidados, números y booleanos, para poder exigir todas las palabras aunque estén en campos diferentes. No incluye los nombres de las propiedades. `data` se conserva en `_source` sin mapping dinámico de su contenido, evitando conflictos entre campos variables de distintos extractores. El texto usa el analizador `standard`; aún no se agregan sinónimos ni otras reglas lingüísticas.

Para publicar sin exponer datos parciales:

1. Se crea un índice nuevo `search-service-documents-<siteId>-<snapshotId>-<identificador>` con un shard y cero réplicas para el entorno local.
2. Se escriben lotes de hasta 500 documentos y se comprueban los errores individuales de bulk.
3. Se ejecuta refresh y se vuelve a comprobar que el snapshot siga siendo el último exitoso.
4. Una operación de aliases reemplaza el destino de `search-service-site-<siteId>` por el índice nuevo, con filtro de propietario. Los aliases anteriores se retiran en la misma operación, exigiendo que existan.
5. Después de publicar, se eliminan únicamente los índices anteriores de ese sitio. Un fallo de limpieza se registra sin invalidar la publicación.

Un snapshot exitoso con cero documentos publica un índice vacío: retira los resultados anteriores. El endpoint `/search` consulta solamente los aliases `search-service-site-<siteId>` de los sitios actuales de la cuenta y filtra siempre por el propietario obtenido de la API Key, nunca consulta directamente índices históricos o de preparación. El alias no sustituye esa autorización.

### Errores y alcance

Si falla preparar los documentos o refrescar el índice, no se cambia el alias anterior y se intenta limpiar solo el índice nuevo. Si falla o vence el tiempo de la publicación, el servidor podría haber aplicado el cambio: no se elimina el índice nuevo en ese caso, para no borrar resultados potencialmente publicados. Pueden quedar índices sin alias si falla esa limpieza; no se implementa una tarea de limpieza general.

El snapshot correctamente guardado en MongoDB permanece `COMPLETED` si falla Elasticsearch. El crawler registra una advertencia, libera `isRunning` y conserva sus documentos; no lo reescribe como `FAILED`. La búsqueda es eventualmente consistente: ante un fallo puede seguir disponible el último snapshot publicado, aunque MongoDB ya tenga uno más reciente. No hay transacción entre MongoDB y Elasticsearch ni una cola de reintentos; la siguiente ejecución exitosa vuelve a intentar publicar su snapshot. `indexLatestSuccessful` se debe invocar manteniendo la reserva del sitio; no se agrega un endpoint público de reindexación.

Las nuevas ejecuciones manuales/programadas se indexan automáticamente. Los documentos anteriores a esta integración no se indexan masivamente al arrancar: los sitios necesitan una nueva ejecución exitosa para publicar resultados. La sincronización de borrado de sitios y la búsqueda pública se implementarán con la próxima etapa.

### Probar

Con Elasticsearch y el backend levantados, crear o ejecutar un sitio con un Script Extractor válido y esperar el snapshot `COMPLETED`. El log debe indicar `Snapshot ... indexado ...: N documentos`. Para inspeccionar un sitio desde una terminal Windows, reemplazar el ID:

```bash
curl.exe --user elastic http://127.0.0.1:9200/search-service-site-ID_DEL_SITIO/_search
```

El comando solicita la contraseña interna de Elasticsearch del `.env`; no se usa la API Key de la cuenta en este acceso local de diagnóstico. Después de una segunda ejecución exitosa deben aparecer solo los documentos nuevos. Un extractor que falla debe conservar los resultados anteriores; uno que devuelva `[]` debe dejarlos vacíos.

Pruebas automatizadas:

```bash
npm test -- src/elasticsearch/snapshot-index.service.spec.ts src/elasticsearch/snapshot-index-source.spec.ts src/crawler/crawl-execution.service.spec.ts
npm run build
npm run lint
```

Se verificó además el servicio contra Elasticsearch real con datos temporales y una fuente MongoDB simulada: conservación de `data`, palabras en distintos campos, filtro de cuenta, reemplazo y snapshot vacío. Se eliminaron los índices temporales. No se ejecutó un crawling de cuentas reales ni se modificaron documentos de usuarios para esa prueba. Referencias: [aliases](https://www.elastic.co/docs/manage-data/data-store/aliases), [bulk](https://www.elastic.co/docs/api/elasticsearch/operation/operation-bulk) y [almacenamiento de objetos sin mapping dinámico](https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/enabled).

## API externa de búsqueda: GET /search

La aplicación externa consume el backend, no Elasticsearch directamente:

```http
GET /search?q=auto+rojo
Authorization: ss_CLAVE_DE_LA_CUENTA
```

El header lleva la clave completa visible en **Mi API Key**, **sin prefijo Bearer**. No se envía body ni ID de cuenta/sitio. La API Key identifica al propietario; no se acepta una sesión/JWT Auth0 como sustituto para este endpoint.

Ejemplo desde Bash o PowerShell, reemplazando el valor del header:

```bash
curl.exe --get "http://localhost:3000/search" --data-urlencode "q=auto rojo" --header "Authorization: ss_CLAVE_DE_LA_CUENTA"
```

La respuesta es un array JSON con los objetos originales completos de `data`, sin envolverlos en metadata de Elasticsearch o del propietario:

```json
[
  { "titulo": "Auto nuevo", "descripcion": "Color rojo", "precio": 18.00 }
]
```

### Reglas

- `q` es obligatorio, debe tener texto y admite hasta 500 caracteres. Parámetros repetidos o desconocidos, como `ownerId` o `siteId`, devuelven 400.
- Las palabras se consultan en `searchText` mediante `match` con `operator: and`, sin interpretar `q` como una expresión de Query String. Pueden coincidir en campos distintos del mismo documento; el analizador `standard` aplica sus reglas de tokenización/minúsculas. No es una frase exacta ni una búsqueda literal por subcadena, y no se agregan sinónimos o fuzzy search.
- Solo se consultan los aliases publicados del último snapshot exitoso indexado de los sitios actuales de la cuenta. Si falla indexar un nuevo snapshot, siguen disponibles los últimos resultados publicados, como se describe en la sección de indexación.
- Un sitio en Stop conserva sus documentos buscables: Stop pausa el crawling, no borra información. Un sitio eliminado de MongoDB deja de formar parte del alcance, aunque queden índices antiguos en Elasticsearch.
- Sin sitios, sin snapshots publicados o sin coincidencias, la respuesta es `[]`.
- Clave ausente, inválida/desconocida o enviada con `Bearer` devuelve 401. Los endpoints de sitios, snapshots y cuenta continúan requiriendo Auth0 y no aceptan la API Key.
- Las respuestas llevan `Cache-Control: no-store`. Si no puede verificarse el alcance en MongoDB, o Elasticsearch falla/devuelve resultados incompletos, se responde 503 sin una lista parcial ni detalles internos.

Para recuperar todos los resultados, el servicio usa un point in time (PIT) y `search_after`, leyendo lotes internos de hasta 500, ordenados por relevancia con desempate estable. Cierra el PIT al finalizar o al fallar; si el cierre no funciona, registra una advertencia y el contexto expira. La API devuelve el array completo en memoria, sin paginación pública: para volúmenes grandes habrá que ampliar el contrato con paginación, en vez de recortar silenciosamente la lista.

### Flujo de los datos

1. El scheduler reserva un sitio en Play cuando vence su `nextExecution` y ejecuta el crawler.
2. El crawler descarga el HTML; Cheerio y el Script Extractor producen los documentos.
3. MongoDB conserva el snapshot y los documentos extraídos. El HTML descargado permanece en memoria, no se almacena como archivo.
4. Al completar correctamente el snapshot, se publica su contenido en Elasticsearch mediante el alias del sitio. La publicación reemplaza los documentos buscables anteriores de ese sitio.
5. `GET /search` identifica la cuenta por su API Key, obtiene sus sitios desde MongoDB y busca en sus aliases de Elasticsearch. Devuelve los objetos extraídos completos.

MongoDB es la fuente persistente para snapshots y documentos; Elasticsearch mantiene la representación destinada a búsquedas. Un snapshot fallido no reemplaza los resultados publicados. Si el snapshot termina correctamente pero falla la indexación, se conserva la publicación anterior y se registra el error. Un snapshot exitoso sin documentos publica una lista vacía para ese sitio.

### Probar desde el sistema

1. Levantar Elasticsearch, backend y frontend.
2. Iniciar sesión, crear un sitio con un extractor válido y esperar su ejecución e indexación exitosas.
3. Abrir **Mi API Key** y copiar la clave.
4. Ejecutar el curl anterior con palabras presentes en los valores extraídos.
5. Probar una clave inválida (401) y otra cuenta: sus resultados deben ser independientes.

### Probar con Postman

1. Crear una petición **GET** a `http://localhost:3000/search`.
2. En **Params**, agregar `q` con palabras que aparezcan en los documentos extraídos, por ejemplo `auto rojo`. Postman se encarga de codificar los espacios.
3. En **Authorization**, seleccionar **No Auth**; en **Headers**, agregar `Authorization` con la API Key completa copiada desde **Mi API Key**, sin `Bearer`.
4. Dejar **Body** vacío y enviar la petición.

Una respuesta 200 contiene un array con todos los documentos coincidentes de la cuenta. Las palabras pueden aparecer en campos diferentes del mismo documento y en cualquier orden. Una respuesta `[]` puede indicar que no hay coincidencias o que todavía no hay un snapshot publicado para los sitios de la cuenta.

| Resultado | Comprobación |
| --- | --- |
| 400 | Revisar que `q` tenga texto, no se repita y no se envíen parámetros adicionales. |
| 401 | Revisar que el header contenga la API Key de la cuenta, completa y sin `Bearer`. |
| 503 | Revisar los logs del backend y la disponibilidad de MongoDB y Elasticsearch. |

Para comprobar el reemplazo, completar otro snapshot exitoso del mismo sitio con datos distintos y repetir la búsqueda. Para comprobar el aislamiento, usar una API Key de otra cuenta. Pasar un sitio a Stop debe detener las siguientes ejecuciones y conservar sus documentos buscables.

### Inspeccionar Elasticsearch con Postman

Estas peticiones son de diagnóstico local y usan credenciales distintas de la API externa. En Postman, seleccionar **Basic Auth**, usuario `elastic` y contraseña `ELASTICSEARCH_PASSWORD` del `.env` del backend.

- `GET http://127.0.0.1:9200/_cat/indices?v`: listar los índices.
- `GET http://127.0.0.1:9200/_cat/aliases?v`: identificar el índice publicado por cada alias `search-service-site-<siteId>`.
- `GET http://127.0.0.1:9200/search-service-site-<siteId>/_search?pretty&size=100`: inspeccionar hasta 100 documentos del sitio, reemplazando `<siteId>` por su ID real. Los datos originales aparecen en `hits.hits[*]._source.data`.

| Acceso | Credencial |
| --- | --- |
| Administración del backend: sitios, snapshots y API Key | Token Auth0 en `Authorization: Bearer <access_token>`. |
| Aplicación externa: `GET /search` | API Key de la cuenta en `Authorization: <API Key>`. |
| Diagnóstico local de Elasticsearch, puerto 9200 | Basic Auth con `elastic` y la contraseña del backend. |

La aplicación externa consume el puerto 3000; no necesita acceso directo a Elasticsearch ni su contraseña.

Swagger en `/api/docs` incluye el esquema `account-api-key`, cuyo valor también es la clave sin Bearer. La ruta no se agregó al proxy del frontend porque está destinada a aplicaciones externas. Los ejemplos curl/aplicaciones servidor no requieren CORS; una aplicación externa ejecutada en un navegador requerirá autorizar explícitamente su origen en la configuración CORS, que esta etapa no amplía.

Pruebas:

```bash
npm test -- src/search/search.spec.ts src/auth/auth.guard.spec.ts
npm run build
npm run lint
```

Las pruebas HTTP automatizadas usan guards reales con MongoDB y Elasticsearch simulados, y verifican autenticación, consulta AND, aislamiento, validación, resultados completos por múltiples lotes y errores. Se probó además el endpoint HTTP real contra Elasticsearch local con 505 coincidencias, dos cuentas, datos originales y snapshot vacío. Esa prueba utilizó claves y fuente MongoDB temporales simuladas; no escribió en MongoDB ni utilizó claves de usuarios. Los índices temporales se eliminaron. Referencias: [match query](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-match-query) y [paginación con PIT/search_after](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/paginate-search-results).

### Alcance de la verificación realizada

La última verificación de implementación completó **319 pruebas automatizadas**, compilación y lint del backend. Además de las pruebas con servicios simulados, se comprobó HTTP contra Elasticsearch real con datos temporales, incluyendo 505 coincidencias, aislamiento entre cuentas y reemplazo por un snapshot vacío. La fuente MongoDB de esa prueba fue simulada: no equivale a una prueba integral sobre datos reales de usuarios.

El usuario también confirmó que la prueba manual con Postman funciona. Esa confirmación no implica que se hayan observado o validado todos los casos anteriores sobre su cuenta. Esta actualización modifica documentación; no vuelve a ejecutar las pruebas de implementación.

La recuperación de ejecuciones bloqueadas por un reinicio y los reintentos automáticos de indexación siguen pendientes.

## Page Resolver, profundidad y errores de páginas enlazadas

La raíz es el nivel 1. `maxDepth = 1` descarga y extrae únicamente esa página, sin ejecutar el resolver. Con profundidad 2 también visita sus enlaces; con profundidad 3 visita un nivel adicional. Se aplica el mismo Script Extractor a todas las páginas y se conserva un único snapshot por corrida.

Sin `pageResolver` o con el campo vacío se obtienen todos los enlaces `a[href]`. Un script personalizado reemplaza esa selección:

```js
function pageResolver(request, response) {
  return $('a.producto[href]').map((_, el) => $(el).attr('href')).get();
}
```

Debe devolver un array de strings, ser sincrónico y terminar en un segundo. Usa Cheerio, `request.url` y `response.body` con las mismas consideraciones de confianza que el extractor. Los enlaces relativos se resuelven desde la URL de la página, contemplando su redirección final. Se eliminan fragmentos y URLs duplicadas; solo se aceptan HTTP/HTTPS con el mismo hostname exacto de la raíz, sin credenciales. Otros subdominios se consideran externos. Las redirecciones externas también se rechazan.

El recorrido es por niveles, con descargas secuenciales por sitio y timeout de 5 segundos por página. Otros sitios pueden seguir ejecutándose. No existe aún un límite de páginas por corrida: una profundidad baja puede igualmente incluir muchos enlaces, particularmente si hay variantes por query string.

Al crear un sitio, la interfaz solicita elegir `linkedPageFailurePolicy`. También se puede editar:

- `FAILED`: se continúa con las páginas restantes, se guardan documentos parciales y errores, pero el snapshot termina fallido y no se indexa. Conserva la última publicación exitosa.
- `COMPLETED`: se continúa y el snapshot termina completado con un aviso y errores visibles. Se indexan los documentos disponibles, reemplazando la publicación anterior incluso para páginas que fallaron.

Por compatibilidad, el backend permite omitir el campo y toma `FAILED`; los sitios existentes sin política también usan ese comportamiento. El snapshot conserva `pageErrors`, con URL y mensaje por página. Fallos de descarga, extracción o resolver de páginas enlazadas siguen esta política; si falla la raíz o la persistencia, el snapshot siempre falla.

Para probar, usar un sitio pequeño con enlaces internos, profundidad 2 y un extractor que incluya `request.url`. Con el resolver vacío, comprobar los documentos de raíz y enlaces únicos. Con un resolver personalizado, comprobar que solo se recorren sus resultados. Probar un enlace inexistente junto a uno válido bajo ambas políticas y revisar `pageErrors`, estado final y publicación en Elasticsearch.

## Prueba de configuración sin persistencia

`POST /sites/test` exige un token Auth0 Bearer y el mismo DTO completo que la creación de sitios. Valida los valores enviados sin buscar un sitio existente. Se usa desde creación y edición para probar los valores actuales del formulario antes de guardarlos.

La prueba comparte el recorrido `traverseSite` con el crawler programado: descarga con timeout de 5 segundos, ejecuta el extractor y, cuando corresponde, el resolver; respeta profundidad, dominio, deduplicación y política de errores de páginas enlazadas. Los resultados se mantienen en memoria. No crea ni modifica sitios, snapshots, documentos, bloqueos, calendarios ni índices de Elasticsearch. No requiere un endpoint diferente para sitios existentes y puede probarse aunque el sitio guardado esté en Stop.

La respuesta 200 contiene `status` (`COMPLETED` o `FAILED`), `pagesVisited`, `documentsExtracted`, `documents` (objetos con `url` y `data`), `pageErrors` y, si falla, `errorMessage`. Un fallo de descarga o script es un resultado de prueba `FAILED`, no un error HTTP del endpoint. Errores de validación del DTO responden 400; autenticación ausente o inválida responde 401. La respuesta usa `Cache-Control: no-store`.

En el formulario, Probar configuración valida los campos sin enviarlos al guardado. Durante la prueba se deshabilitan la edición y el guardado; se muestran el estado, los errores con sugerencias y los documentos obtenidos. Cero documentos es un resultado válido, señalado para revisar selectores. Editar un campo descarta el resultado anterior. La prueba no garantiza que la página conserve el mismo contenido en una ejecución futura.

Las pruebas HTTP del endpoint usan guards y crawler reales, con verificación JWT y descargas simuladas. Se comprueba el recorrido, las dos políticas de error, validación, autenticación, resultados vacíos y errores de scripts. El módulo de prueba no registra servicios de MongoDB, snapshots ni Elasticsearch, comprobando que la operación no necesita servicios de escritura.

## Notificaciones de corridas fallidas

`GET /snapshots/notifications` está protegido por Auth0 y devuelve los snapshots `FAILED` de los sitios actuales de la cuenta, ordenados por `finishedAt` e ID descendentes. La respuesta contiene únicamente `id`, `siteId`, `siteName`, `failedAt` y `message`, con `Cache-Control: no-store`. No admite seleccionar otra cuenta; el propietario proviene del JWT. Se excluyen los sitios eliminados y las corridas completadas, aunque tengan errores en páginas enlazadas. Un índice compuesto de sitio, estado y fecha facilita la consulta.

No se duplica el almacenamiento de fallos ni se incorporan colas o WebSockets: los avisos se derivan del historial persistido de snapshots, incluidos los ocurridos mientras la interfaz estaba cerrada. Las pruebas de configuración no generan avisos porque no guardan snapshots.

La campana del frontend consulta los avisos al abrir la aplicación, cada 15 segundos mientras la pestaña está visible y al recuperar el foco. Evita solicitudes superpuestas y cancela la consulta al desmontarse. Muestra el contador de no leídos y permite abrir la corrida exacta mediante `/sites/<siteId>/snapshots?snapshot=<snapshotId>`. También permite marcar todos como leídos. El estado de lectura se almacena en localStorage, separado por cuenta y sincronizado entre pestañas; no se sincroniza entre dispositivos. Si el almacenamiento no está disponible, se conserva en memoria durante la sesión de la interfaz.

Las pruebas HTTP verifican autenticación, aislamiento entre cuentas, orden/proyección, ausencia de sitios, exclusión de sitios eliminados y corridas completadas. MongoDB y la verificación JWT se simulan; se utiliza el guard y los servicios reales de la aplicación.

## Archivado de sitios

Cada sitio incorpora `isArchived`, con default `false`; registros anteriores sin el campo se consideran no archivados. `GET /sites` devuelve únicamente los no archivados de la cuenta. `GET /sites/archived` devuelve sus archivados. `POST /sites/:id/archive`, protegido por Auth0 y propietario, actualiza atómicamente `isArchived = true` e `isEnabled = false`. Es idempotente y no borra snapshots, documentos ni índices publicados.

El scheduler excluye archivados y la reserva de ejecución comprueba de nuevo el campo en su filtro atómico, incluso si cambia después de consultar los pendientes. Un PATCH que intente Play también exige `isArchived != true` en la escritura y devuelve 409 para sitios archivados. Sitios ajenos o inexistentes siguen devolviendo 404. El DTO público no permite modificar `isArchived` directamente.

`POST /sites/:id/unarchive`, protegido por Auth0 y propietario, devuelve 200. Sobre un sitio archivado actualiza atómicamente `isArchived = false` e `isEnabled = false`, sin modificar calendario, configuración, historial ni el bloqueo de una corrida existente. La interfaz ofrece Desarchivar sitio en su configuración y vuelve al listado principal en Stop. Play se activa por separado. Si ya estaba desarchivado, devuelve el sitio sin modificarlo, evitando que un reintento detenga uno que ya se activó. Sitios ajenos o inexistentes responden 404.

Si el sitio se archiva durante una ejecución, el trabajo ya reservado puede terminar; liberar su reserva solo cambia `isRunning`, preservando el archivado y Stop. Sus documentos publicados siguen disponibles en búsquedas, igual que los sitios en Stop. Los avisos de fallos anteriores también se conservan.

La configuración del sitio incluye Archivar sitio. El listado principal incorpora acceso a `/sites/archived`, con las mismas cards, búsqueda por nombre/URL y filtro de última corrida, pero sin botón Play/Stop. Desde allí se puede consultar su historial y editar sus valores, sin habilitarlo. La operación de archivar no guarda cambios pendientes del formulario.

## Eliminación lógica de sitios archivados

`DELETE /sites/:id` requiere Auth0, propietario y body `{ "confirmationName": "Nombre exacto del sitio" }`. Solo se permite sobre sitios archivados. El DTO rechaza valores inválidos y campos adicionales. Un nombre incorrecto responde 400; un sitio no archivado responde 409; un sitio ajeno, inexistente o ya eliminado responde 404. Una eliminación correcta responde 200 con `{ "deleted": true }`.

La escritura es un `findOneAndUpdate` atómico cuyo filtro incluye propietario, `isArchived = true`, `isDeleted != true` y el nombre de confirmación. Guarda `isDeleted = true`, `deletedAt`, `isArchived = true` e `isEnabled = false`. No llama a operaciones de borrado físico ni modifica propietario, configuración, calendario, snapshots, documentos o índices publicados. Los nuevos registros tienen `isDeleted = false` y `deletedAt = null`; los anteriores sin marca continúan visibles.

Todos los listados, lecturas, modificaciones, archivado/desarchivado, selección de sitios para búsqueda, avisos y reservas excluyen `isDeleted = true`. Los DTO públicos no admiten cambiar la marca ni la fecha. No se ofrece papelera ni endpoint de restauración: conocer el ID no permite recuperar el acceso. Los índices antiguos se conservan, pero `/search` no los consulta porque su alcance se obtiene de los sitios no eliminados de MongoDB. Los snapshots y documentos conservados tampoco son accesibles por sus IDs porque se valida su sitio.

La configuración de archivados muestra Eliminar sitio, en rojo, debajo de Desarchivar sitio. Un diálogo exige escribir el nombre persistido, evitando usar cambios del formulario aún sin guardar. Tras confirmar, vuelve a Archivados. La confirmación también se valida en el servidor para evitar que un renombrado o desarchivado concurrente autorice una eliminación incorrecta.

La retención permite al administrador investigar o recuperar información mediante procedimientos administrativos fuera de la API de clientes. No se añade un rol ni una ruta administrativa. La limpieza de una reserva ya iniciada puede actualizar `isRunning` después de la eliminación, pero nunca levanta la marca ni reactiva el sitio. La protección de lectura del sitio también impide publicar un snapshot nuevo después de detectar su eliminación.

Las pruebas HTTP con JWT y servicios reales, y persistencia en memoria, comprueban conservación de registros, confirmación, pertenencia, exclusión de los listados y bloqueo de rutas de acceso/recuperación. Pruebas adicionales cubren alcance de búsqueda con índices retenidos, exclusión de avisos y rechazo atómico de reservas concurrentes.

## Contactos de clientes por cuenta

`AccountClientsModule` administra la colección `accountclients`, con `ownerId` inmutable, `fullName`, `phone`, `email` y timestamps. Un índice único sobre `ownerId` y `email` impide repetir un correo en la misma cuenta, incluso ante altas concurrentes; distintas cuentas pueden registrar el mismo correo.

Los tres endpoints exigen Auth0, no API Key de búsqueda, y usan exclusivamente el propietario del JWT:

- `GET /account/clients`: devuelve los contactos propios ordenados por nombre e ID, proyectando `_id`, `fullName`, `phone` y `email`.
- `POST /account/clients`: recibe nombre completo, teléfono y correo; devuelve 201. Los textos se recortan, el correo se normaliza a minúsculas y se valida su formato. El nombre admite hasta 120 caracteres; el teléfono se conserva como texto, admite signos y espacios habituales y requiere al menos seis dígitos y hasta 40 caracteres. El correo admite hasta 254 caracteres. Campos adicionales, incluido `ownerId`, se rechazan con 400. Un correo duplicado responde 409.
- `DELETE /account/clients/:id`: quita únicamente un contacto propio, respondiendo `{ "removed": true }`. IDs inválidos responden 400 y registros ajenos o inexistentes, 404. Quitar contactos es independiente del borrado lógico de sitios: aquí se elimina solo el registro de contacto.

Las respuestas usan `Cache-Control: no-store`. Agregar o quitar un contacto no rota ni revoca API Keys y no modifica sitios, snapshots o documentos. Por decisión de alcance, todavía no se conectan los contactos a un proveedor de correo ni se envían avisos. La rotación manual y automática son independientes del listado. No se agregan dependencias ni variables de entorno de correo hasta implementar el envío.

Las pruebas HTTP usan controladores, servicios, DTO y validación JWT reales con claves locales; MongoDB y la resolución JWKS remota se simulan. Cubren normalización, validación, proyección, pertenencia, concurrencia de duplicados y exclusión de acceso con API Keys.

## Calendario de rotación automática de API Keys

`GET /account/api-key/rotation-settings` devuelve `rotationFrequency` (`MANUAL`, `MONTHLY` o `YEARLY`), `nextRotationAt` y `lastRotatedAt`. No crea registros ni devuelve material sensible. `PATCH` recibe únicamente `rotationFrequency`; ambos requieren Auth0 y usan la cuenta del JWT, con `Cache-Control: no-store`. La frecuencia inválida o campos extra responden 400. Cambios concurrentes pueden responder 409 para recargar.

La cuenta guarda el calendario dentro de `accountapikeys`. Por defecto y para registros anteriores, la frecuencia es manual y no hay próxima fecha. Activar mensual/anual crea una clave inicial si aún no existe, pero no reemplaza una vigente. Al activar o cambiar de frecuencia se calcula la próxima fecha desde el guardado. Reenviar la frecuencia actual conserva la fecha. Desactivar pone la próxima fecha en null y conserva la clave. La rotación manual actualiza `lastRotatedAt` y reinicia el plazo de la frecuencia activa.

Se usan meses/años calendario en UTC, conservando hora y ajustando al último día disponible: 31/01/2026 pasa a 28/02/2026 y 29/02/2024 anual pasa a 28/02/2025. Los siguientes plazos se calculan desde cada rotación real. La interfaz muestra las fechas en el horario del navegador.

`ApiKeyRotationSchedulerService`, registrado en SchedulerModule con `@nestjs/schedule`, revisa las cuentas pendientes cada minuto, con `waitForCompletion`. No crea un cron por cuenta ni depende de que el usuario esté conectado. Si una fecha venció durante un reinicio, rota una sola vez al volver a revisar y calcula la próxima desde ese momento, sin ejecutar todas las rotaciones omitidas.

La escritura reemplaza el material de la clave, última y próxima fecha y `rotationVersion` de forma atómica. El filtro combina propietario, hash, versión, frecuencia y fecha vencida. Configurar o rotar manualmente también verifica y cambia la versión. Así, una desactivación o modificación concurrente invalida una reserva anterior sin reactivar la política; dos verificaciones no rotan dos veces la misma versión. Los registros antiguos sin versión usan cero. El índice de frecuencia y próxima fecha facilita la consulta de pendientes.

Un fallo de una cuenta se registra sin material sensible y no bloquea las otras. Las que no pudieron rotar quedan pendientes para la siguiente revisión. Una rotación completada nunca se revierte ni conserva la clave anterior. La nueva sigue visible en Mi API Key y las búsquedas verifican el nuevo hash. La clave interna de cifrado no cambia. Los contactos, sitios, snapshots y documentos no se modifican y todavía no se envían correos.

Las pruebas simulan fechas y persistencia para cubrir fines de mes, años bisiestos, frecuencias, activación, desactivación, reinicio tardío, reprogramación manual, cuentas anteriores, concurrencia, fallos independientes y el disparo cron. La verificación HTTP cubre autenticación y pertenencia con JWT firmados localmente.

# Search Service — Instrucciones para Codex

## Contexto
Proyecto universitario desarrollado con NestJS y MongoDB.

El sistema permite registrar sitios, realizar crawling,
almacenar snapshots y buscar documentos extraídos.

## Forma de trabajo
- Trabajar de manera incremental.
- Implementar una sola tarea por solicitud.
- Analizar el código existente antes de proponer cambios.
- Reutilizar servicios, módulos y esquemas existentes.
- Priorizar soluciones simples y funcionales.
- No realizar refactorizaciones innecesarias.
- No agregar funcionalidades fuera del alcance solicitado.
- Consultar las decisiones de arquitectura que no estén claras.

## Antes de implementar
- Explicar brevemente el enfoque.
- Identificar los archivos que se modificarán.
- Esperar aprobación cuando se solicite planificación.

## Después de implementar
- Resumir los archivos modificados.
- Explicar cómo probar la funcionalidad.
- Ejecutar las verificaciones disponibles.
- Informar errores o limitaciones.
- No avanzar automáticamente a la siguiente tarea.
