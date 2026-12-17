import Link from 'next/link';

const cardClass = 'scroll-mt-28 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_6px_20px_-8px_rgba(15,23,42,0.18)] dark:border-slate-700/80 dark:bg-slate-900 sm:p-6';
const linkClass = 'font-medium text-blue-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-300';
const sections = [
  { id: 'primer-sitio', label: '1. Rastrear tu primer sitio' },
  { id: 'extraer-datos', label: '2. Elegir qué datos extraer' },
  { id: 'recorrer-enlaces', label: '3. Recorrer otras páginas' },
  { id: 'revisar-corridas', label: '4. Revisar las corridas' },
  { id: 'activar-detener-corridas', label: '5. Activar o detener corridas' },
  { id: 'editar-sitio', label: '6. Cambiar la configuración de un sitio' },
  { id: 'buscar-documentos', label: '7. Consumir los documentos' },
  { id: 'notificaciones', label: '8. Notificaciones' },
  { id: 'clientes', label: '9. Clientes' },
  { id: 'problemas-frecuentes', label: 'Problemas frecuentes' },
];

export default function HelpPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 font-sans dark:bg-slate-950 sm:px-8">
      <div className="mx-auto w-full max-w-4xl">
        <Link href="/" className={`text-sm ${linkClass}`}>← Volver a mis sitios</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">Ayuda y primeros pasos</h1>

        <nav aria-label="Contenido de la guía" className={`mt-6 ${cardClass}`}>
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">¿Por dónde empezar?</h2>
          <ul className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {sections.map(section => <li key={section.id}><a href={`#${section.id}`} className={linkClass}>{section.label}</a></li>)}
          </ul>
        </nav>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          <section id="primer-sitio" aria-labelledby="first-site-title" className={cardClass}>
            <h2 id="first-site-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">1. Rastrear tu primer sitio</h2>
            <ol className="mt-4 list-decimal space-y-3 pl-5">
              <li>Abrí <Link href="/sites/new" className={linkClass}>Nuevo Sitio</Link> y escribí un nombre y la URL completa, incluyendo <code>https://</code> o <code>http://</code>.</li>
              <li>Para empezar, elegí profundidad <strong>1</strong>: se visita únicamente la página raíz.</li>
              <li>Indicá un intervalo entre ejecuciones: <strong>00:05</strong> significa cada cinco minutos y <strong>02:30</strong>, cada dos horas y media. Se permiten horas mayores a 23; <strong>00:00</strong> no es válido.</li>
              <li>Ingresá un Script Extractor como el del siguiente paso. Podés dejar Page Resolver vacío.</li>
              <li>Elegí qué hacer ante errores de páginas enlazadas. Antes de guardar, podés usar <strong>Probar configuración</strong> para revisar los documentos y errores que se obtendrían.</li>
              <li>Si la configuración es la que querés usar, presioná <strong>Crear Sitio</strong>.</li>
            </ol>
            <p className="mt-4 rounded-xl bg-blue-50 p-3 text-blue-800 dark:bg-blue-950 dark:text-blue-300">El sitio se crea en Play. Su primera ejecución queda programada para después del intervalo configurado; el sistema revisa los sitios pendientes cada minuto.</p>
          </section>

          <section id="extraer-datos" aria-labelledby="extract-title" className={cardClass}>
            <h2 id="extract-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">2. Elegir qué datos extraer</h2>
            <p className="mt-3">El Script Extractor indica qué información guardar de cada página. Usa <strong>Cheerio</strong> para seleccionar elementos del HTML mediante <code>$</code> y debe devolver un array de objetos.</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100"><code>{`function extract(request, response) {
  return [{
    titulo: $('title').first().text().trim(),
    encabezado: $('h1').first().text().trim(),
    url: request.url
  }];
}`}</code></pre>
            <p className="mt-3">Este ejemplo obtiene el título, el primer encabezado y la URL. Adaptá los selectores al sitio que quieras consultar. <code>response.body</code> contiene el HTML descargado.</p>
            <p className="mt-3">El script debe ser sincrónico y terminar en menos de un segundo. El crawler descarga HTML; no ejecuta el JavaScript de la página como un navegador.</p>
          </section>

          <section id="recorrer-enlaces" aria-labelledby="links-title" className={cardClass}>
            <h2 id="links-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">3. Recorrer otras páginas</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li><strong>Profundidad 1:</strong> solo la raíz. Si especificaste un Page Resolver no se utilizará.</li>
              <li><strong>Profundidad 2:</strong> la raíz y los enlaces seleccionados en ella.</li>
              <li><strong>Profundidad 3:</strong> también los enlaces de esas páginas, y así sucesivamente.</li>
            </ul>
            <p className="mt-3">Con el Page Resolver vacío se siguen todos los enlaces del mismo dominio. Si lo completás, se siguen únicamente los enlaces que devuelve tu script. Se aplica el mismo extractor a cada página.</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100"><code>{`function pageResolver(request, response) {
  return $('a.producto[href]')
    .map((_, elemento) => $(elemento).attr('href'))
    .get();
}`}</code></pre>
            <p className="mt-3">Este ejemplo selecciona enlaces con la clase <code>producto</code>. El resolver debe devolver un array de enlaces como strings; pueden ser relativos. Se omiten URLs repetidas y externas. El dominio debe coincidir exactamente: otro subdominio, incluido un cambio a <code>www</code>, se considera externo.</p>
            <p className="mt-3">Empezá con poca profundidad: una página puede tener muchos enlaces y una corrida puede tardar más al recorrerlos.</p>
            <h3 className="mt-5 font-semibold text-slate-900 dark:text-slate-100">¿Qué pasa si falla una página enlazada?</h3>
            <p className="mt-2">Podés elegir esta opción al crear o editar el sitio. En ambos casos se continúa con las otras páginas y se registra cada error:</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li><strong>Fallido:</strong> guarda los resultados parciales para revisión y mantiene los documentos publicados anteriormente en el buscador.</li>
              <li><strong>Completado:</strong> publica los documentos disponibles y muestra los errores en el snapshot. Esta publicación reemplaza la anterior, incluidos los documentos de páginas que fallaron.</li>
            </ul>
            <p className="mt-3">Si falla la raíz o el guardado de los documentos, la corrida siempre queda fallida.</p>
          </section>

          <section id="revisar-corridas" aria-labelledby="snapshots-title" className={cardClass}>
            <h2 id="snapshots-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">4. Revisar las corridas</h2>
            <p className="mt-3">En <Link href="/" className={linkClass}>Mis sitios</Link> cada card muestra el estado de la última corrida. Abrí <strong>Ver Snapshots</strong> y seleccioná una corrida para consultar las páginas descargadas, los documentos extraídos y los errores registrados. Recargá el listado para consultar un estado actualizado.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li><strong>En ejecución:</strong> el crawler está trabajando.</li>
              <li><strong>Completado:</strong> la extracción finalizó y se intenta publicar en el buscador. Revisá si hay avisos de errores en páginas enlazadas.</li>
              <li><strong>Fallido:</strong> revisá el motivo y las sugerencias dentro del snapshot. Los documentos de esa corrida no se publican.</li>
            </ul>
          </section>

          <section id="activar-detener-corridas" aria-labelledby="crawl-controls-title" className={cardClass}>
            <h2 id="crawl-controls-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">5. Activar o detener corridas</h2>
            <p className="mt-3">En Mis sitios, el botón de cada card indica si el rastreo está habilitado. Presionalo para alternar entre estas opciones:</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li><strong>Play · Activo:</strong> permite las próximas ejecuciones según el intervalo configurado. Al presionarlo pasa a Stop.</li>
              <li><strong>Stop · Detenido:</strong> impide iniciar nuevas corridas. No interrumpe una que ya esté en ejecución ni quita los documentos publicados del buscador. Al presionarlo vuelve a Play.</li>
            </ul>
            <p className="mt-3">Volver a Play no inicia una corrida inmediatamente: si su fecha ya venció, se ejecutará en una próxima revisión del sistema. Estos controles son independientes del estado de la última corrida.</p>
          </section>

          <section id="editar-sitio" aria-labelledby="edit-site-title" className={cardClass}>
            <h2 id="edit-site-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">6. Cambiar la configuración de un sitio</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5">
              <li>Ingresá a <Link href="/" className={linkClass}>Mis sitios</Link> y buscá el sitio que querés modificar.</li>
              <li>Presioná el ícono de engranaje de su card para abrir <strong>Editar Configuración del Sitio</strong>.</li>
              <li>Modificá el nombre, la URL raíz, la profundidad máxima, el intervalo, los scripts o la opción ante errores de páginas enlazadas.</li>
              <li>Podés presionar <strong>Probar configuración</strong> para comprobar los valores que tenés en el formulario, incluso antes de guardarlos.</li>
              <li>Presioná <strong>Guardar Cambios</strong> para aplicarlos, o <strong>Cancelar</strong> para volver sin guardar.</li>
            </ol>
            <p className="mt-3">La prueba muestra resultados temporales: no guarda cambios, no crea snapshots, no publica documentos ni modifica la programación. Recorre las páginas según la profundidad, el Page Resolver y la opción elegida ante errores. Si modificás los campos, volvé a probar para obtener un resultado actualizado.</p>
            <p className="mt-3">Los cambios se utilizan en las próximas corridas; una que ya comenzó continúa con su configuración inicial. Cambiar el intervalo programa la próxima ejecución a partir del momento de guardar. Mantener el mismo intervalo conserva la programación existente.</p>
            <p className="mt-3">Editar el sitio no cambia su estado Play/Stop ni modifica los snapshots anteriores. Los documentos publicados se reemplazan cuando una nueva corrida se completa y se publica.</p>
            <h3 className="mt-5 font-semibold text-slate-900 dark:text-slate-100">Archivar un sitio</h3>
            <p className="mt-2">Al final de la configuración encontrás <strong>Archivar sitio</strong>. Al presionarlo, el sitio se detiene y se quita del listado principal. Usá el botón <strong>Archivados</strong> en Mis sitios para consultar su configuración y sus snapshots.</p>
            <p className="mt-3">Los sitios archivados no pueden pasar a Play ni iniciar nuevas corridas programadas. Sus documentos publicados siguen disponibles para buscar. Si había una corrida en ejecución al archivarlo, puede terminar.</p>
            <p className="mt-3">Para recuperarlo, abrí su configuración desde <strong>Archivados</strong> y presioná <strong>Desarchivar sitio</strong>. Volverá al listado principal en Stop, conservando su configuración e historial. Activá Play cuando quieras reanudar las corridas.</p>
            <h3 className="mt-5 font-semibold text-red-700 dark:text-red-300">Eliminar un sitio archivado</h3>
            <p className="mt-2">Debajo de Desarchivar sitio encontrás <strong>Eliminar sitio</strong>, en rojo. Para confirmar, escribí el nombre exacto del sitio en la ventana que se abre. Podés cancelar antes de confirmar.</p>
            <p className="mt-3">Una vez eliminado, no podrás volver a verlo, desarchivarlo ni consultar sus snapshots o documentos desde tu cuenta. Tampoco aparecerán sus documentos en las búsquedas.</p>
          </section>

          <section id="buscar-documentos" aria-labelledby="search-title" className={cardClass}>
            <h2 id="search-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">7. Consumir los documentos</h2>
            <p className="mt-3">Abrí <Link href="/account/api-key" className={linkClass}>Mi API Key</Link> desde el menú de perfil y copiá la clave de tu cuenta. Una aplicación externa puede consultar el backend enviándola en el header <code>Authorization</code>, sin el prefijo <code>Bearer</code>.</p>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-gray-900 p-4 text-xs text-gray-100"><code>{`GET /search?q=palabra1+palabra2
Authorization: <API_KEY_DE_TU_CUENTA>`}</code></pre>
            <p className="mt-3">La búsqueda utiliza la última publicación exitosa de cada sitio. Si una corrida falla o no se puede indexar, se conserva la publicación anterior. Un array vacío <code>[]</code> indica que no hay coincidencias o documentos publicados para consultar.</p>
            <h3 className="mt-5 font-semibold text-slate-900 dark:text-slate-100">Rotar la API Key</h3>
            <p className="mt-2">En <strong>Mi API Key</strong>, presioná <strong>Rotar API Key</strong> y confirmá para generar una nueva. La anterior dejará de funcionar para todos los clientes que la usaban. Copiá la nueva y compartila únicamente con quienes deban conservar el acceso.</p>
            <p className="mt-3">Tu cuenta mantiene una sola clave activa. Rotarla no modifica tus sitios ni documentos. Si la clave cambió desde otra pestaña, actualizá la clave mostrada antes de volver a intentar.</p>
            <h3 className="mt-5 font-semibold text-slate-900 dark:text-slate-100">Rotación automática</h3>
            <p className="mt-2">En <Link href="/account/settings" className={linkClass}>Configuración</Link>, habilitá <strong>Rotación automática de API Key</strong>, elegí <strong>Mensual</strong> o <strong>Anual</strong> y guardá los cambios. Ahí podés consultar la próxima fecha programada y la última rotación.</p>
            <p className="mt-3">El plazo comienza al activar o cambiar la frecuencia. Una rotación manual reinicia ese plazo; guardar la misma frecuencia no lo posterga. Al desactivar la opción se conserva la clave actual y se detienen las rotaciones automáticas.</p>
            <p className="mt-3">Los avisos por correo todavía no están habilitados. Cada rotación automática también invalida la clave anterior: asegurate de compartir la nueva con los clientes que deban mantener el acceso.</p>
          </section>

          <section id="notificaciones" aria-labelledby="notifications-title" className={cardClass}>
            <h2 id="notifications-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">8. Notificaciones</h2>
            <p className="mt-3">La campana junto a tu perfil avisa cuando una corrida falla y muestra cuántos avisos tenés sin leer. También muestra los fallos ocurridos mientras no estabas conectado.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Presioná un aviso para ver el sitio, el motivo del fallo y abrir su snapshot. Al abrirlo, se marca como leído.</li>
              <li>Usá <strong>Marcar todas como leídas</strong> para quitar el indicador de pendientes.</li>
              <li>Presioná <strong>Limpiar</strong> para quitar los avisos ya leídos de la lista. Los pendientes se conservan y los snapshots no se eliminan.</li>
            </ul>
            <p className="mt-3">La lectura y la limpieza se guardan por cuenta en este navegador. Las pruebas de configuración no generan notificaciones.</p>
          </section>

          <section id="clientes" aria-labelledby="clients-title" className={cardClass}>
            <h2 id="clients-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">9. Clientes</h2>
            <p className="mt-3">Abrí <Link href="/account/clients" className={linkClass}>Clientes</Link> desde el menú de perfil para administrar los contactos de tu cuenta.</p>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Para agregar un cliente, completá su <strong>nombre y apellido</strong>, <strong>número de teléfono</strong> y <strong>correo electrónico</strong>, y presioná <strong>Agregar cliente</strong>.</li>
              <li>El listado muestra los contactos registrados. No se permiten correos repetidos dentro de una misma cuenta.</li>
              <li>Presioná <strong>Quitar</strong> junto a un cliente para eliminarlo del listado.</li>
            </ul>
            <p className="mt-3">Si un cliente deja de tener acceso al servicio, quitá su contacto y rotá la API Key. La clave anterior dejará de funcionar para todos; compartí la nueva únicamente con los clientes que deban conservar el acceso.</p>
            <p className="mt-3">Agregar o quitar contactos no cambia la API Key por sí solo. Por ahora, el listado guarda los datos de los clientes; el envío de avisos por correo todavía no está habilitado.</p>
          </section>

          <section id="problemas-frecuentes" aria-labelledby="problems-title" className={cardClass}>
            <h2 id="problems-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">Problemas frecuentes</h2>
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-700">
              <details className="py-3"><summary className="cursor-pointer font-medium">Mi sitio todavía no se ejecutó</summary><p className="mt-2">Comprobá que esté en Play y haya transcurrido el intervalo. La revisión de pendientes es cada minuto.</p></details>
              <details className="py-3"><summary className="cursor-pointer font-medium">La corrida aparece como Fallido</summary><p className="mt-2">Abrí su snapshot para ver el motivo. HTTP 403 puede indicar acceso restringido; HTTP 429, demasiadas solicitudes; HTTP 404, una página inexistente. Cada descarga tiene un timeout de cinco segundos. Revisá también los errores del extractor o del resolver.</p></details>
              <details className="py-3"><summary className="cursor-pointer font-medium">El extractor no encuentra datos</summary><p className="mt-2">Revisá los selectores y que el contenido exista en el HTML descargado. Los datos que aparecen después de ejecutar JavaScript en el navegador pueden no estar disponibles. Devolver un array vacío es válido y no genera por sí solo un fallo.</p></details>
            </div>
          </section>

          <p className="pb-4">También podés cambiar la apariencia en <Link href="/account/settings" className={linkClass}>Configuración</Link>: claro, oscuro o según tu sistema operativo.</p>
        </div>
      </div>
    </main>
  );
}
