# Search Service

Servicio para rastrear páginas web, extraer documentos y consultarlos mediante una API Key por cuenta.

Esta guía permite ejecutar frontend, backend, MongoDB y Elasticsearch con Docker. La autenticación utiliza la aplicación Auth0 proporcionada para la entrega.

## Requisitos

- Docker Desktop instalado e iniciado, con contenedores Linux y Docker Compose.
- Conexión a Internet.
- Puertos **3000**, **3001** y **9200** disponibles.
- Se recomienda disponer de al menos **6 GB de memoria para Docker**.

No es necesario instalar Node.js, MongoDB ni Elasticsearch por separado.

## 1. Abrir el proyecto

Cloná el repositorio y entrá en su carpeta:

```sh
git clone https://github.com/NicaOB/search-service-app.git
cd search-service-app
```

El frontend y el backend están incluidos como carpetas normales; no se necesitan comandos de submódulos. Deben encontrarse juntos:

```text
compose.yaml
.env.example
deployment/
search-service-backend/
search-service-frontend/
```

**Ejecutá todos los comandos siguientes desde esa carpeta raíz.**

## 2. Preparar la configuración

```sh
docker compose -f deployment/setup.compose.yaml run --rm setup
```

Este comando crea el archivo **`.env` de la raíz** y genera los secretos necesarios. El contenedor temporal se elimina al finalizar; el archivo permanece. Ejecutarlo nuevamente conserva los valores existentes.

Abrí ese archivo y completá únicamente estos cuatro campos con los valores entregados por el responsable del proyecto:

| Variable | Valor que debés ingresar |
| --- | --- |
| `AUTH0_DOMAIN` | Dominio de Auth0. |
| `AUTH0_CLIENT_ID` | Identificador de la aplicación. |
| `AUTH0_CLIENT_SECRET` | Secreto de la aplicación. |
| `AUTH0_AUDIENCE` | Identificador de la API. |

Los demás secretos ya fueron generados: **conservalos sin modificarlos**. Las credenciales se entregan por un canal privado y no deben publicarse en Git.

Docker solo utiliza el `.env` de la raíz. No hace falta configurar `search-service-frontend/.env.local` ni `search-service-backend/.env`; esos archivos corresponden al desarrollo manual.

> Si recibiste un `.env` de evaluación ya completo, ubicalo en la raíz y continuá con el paso 3.

## 3. Levantar el sistema

```sh
docker compose up -d --build --wait --wait-timeout 300
```

La primera ejecución puede demorar varios minutos mientras descarga las imágenes e instala las dependencias. Al finalizar, comprobá el estado:

```sh
docker compose ps
```

Los cuatro servicios deben figurar como **healthy**. Abrí **http://localhost:3001** e iniciá sesión con la cuenta de evaluación o registrate desde la pantalla de Auth0.

La base de evaluación comienza vacía y se guarda localmente. Cada cuenta tiene sus propios sitios y documentos.

## 4. Realizar una primera prueba

Desde **Mis sitios → Nuevo Sitio**, ingresá:

| Campo | Valor |
| --- | --- |
| Nombre | Prueba de frases |
| URL | `https://quotes.toscrape.com/` |
| Frecuencia | `00:01` (cada minuto) |
| Profundidad máxima | `1` |
| Page Resolver | Dejar vacío |

En **Script Extractor**, pegá:

```js
function extract(request, response) {
  return $('.quote').map((_, element) => ({
    texto: $(element).find('.text').text().trim(),
    autor: $(element).find('.author').text().trim(),
    url: request.url
  })).get();
}
```

Presioná **Probar configuración** para revisar el resultado sin guardar documentos. Luego presioná **Crear Sitio** y dejalo en **Play · Activo**.

La primera corrida se programa después del intervalo configurado y el sistema revisa los pendientes cada minuto. Esperá aproximadamente uno o dos minutos y accedé a **Ver Snapshots** para revisar la corrida completada y sus documentos.

### Buscar desde Postman

Copiá la clave desde **Mi API Key** y realizá esta petición:

```http
GET http://localhost:3000/search?q=world
Authorization: <API Key de la cuenta>
```

Agregá `Authorization` en la pestaña **Headers**, con la clave como valor, **sin el prefijo `Bearer`**. No se necesita un cuerpo de petición.

La respuesta es una lista de documentos que contienen todas las palabras buscadas, correspondientes a la última corrida exitosa publicada de cada sitio de esa cuenta. Debe haber finalizado una corrida exitosa: **Probar configuración** por sí solo no publica documentos.

La documentación de los endpoints está disponible en **http://localhost:3000/api/docs**.

## Detener y volver a iniciar

Para detener el sistema conservando los datos:

```sh
docker compose down
```

Para volver a iniciarlo:

```sh
docker compose up -d --wait --wait-timeout 300
```

Los datos permanecen en volúmenes Docker. **Conservá también el `.env` original y no uses `docker compose down -v`**, ya que esa opción elimina los volúmenes y sus datos.

## Problemas de inicio

| Problema | Qué revisar |
| --- | --- |
| Docker no responde | Iniciar Docker Desktop y esperar a que esté listo. |
| Falta una variable de entorno | Completar los cuatro valores de Auth0 en el `.env` de la raíz. |
| Un puerto está ocupado | Detener la aplicación que usa ese puerto, por ejemplo una instancia de desarrollo del proyecto. |
| Un servicio no queda saludable | Consultar `docker compose logs --tail 100`. Si falta memoria, aumentar la disponible para Docker. |
| Auth0 rechaza el inicio de sesión | Verificar las credenciales recibidas y consultar al responsable de la entrega. |
| La búsqueda devuelve una lista vacía | Comprobar que exista una corrida completada, que la clave corresponda a esa cuenta y que las palabras estén en sus documentos. |

Después de corregir el `.env`, repetí el comando del paso 3.

## Nota para quien prepara la entrega

La aplicación Auth0 debe permitir el callback `http://localhost:3001/auth/callback`, el cierre de sesión `http://localhost:3001` y el acceso al audience configurado. Los evaluadores reutilizan esa aplicación; no necesitan crear un tenant propio. Cambiar el puerto del frontend también requiere autorizar las nuevas URLs en Auth0.

Si ya tenés Auth0 configurado en el entorno de desarrollo, podés completar sus credenciales automáticamente:

```sh
docker compose -f deployment/setup.compose.yaml run --rm setup --reuse-auth0
```

Esta opción completa los valores de Auth0 que falten usando los archivos de entorno del frontend. No copia la conexión a la base de desarrollo ni sus claves de cifrado.

Entregá los archivos de la raíz, `deployment` y ambas aplicaciones con sus Dockerfiles y `package-lock.json`. Excluí `node_modules`, `.next`, `dist` y los archivos de entorno de desarrollo. Compartí las credenciales de evaluación por un canal privado.

El archivo `search-service-backend/compose.yaml` corresponde al Elasticsearch de desarrollo. Para esta guía se utiliza exclusivamente el `compose.yaml` de la raíz.
