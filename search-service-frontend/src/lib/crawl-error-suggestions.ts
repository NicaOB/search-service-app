export function getCrawlErrorSuggestions(errorMessage?: string): string[] {
  const message = errorMessage?.trim() || '';
  if (/page resolver/i.test(message)) {
    return [
      'Definí function pageResolver(request, response) y devolvé un array de enlaces como strings.',
      'Usá código sincrónico que termine en menos de un segundo, o dejá el campo vacío para seguir los enlaces internos automáticamente.',
    ];
  }

  // Extractor errors can include arbitrary script text, including HTTP codes.
  if (/script extractor|\bextract\b/i.test(message)) {
    if (/límite de 1 segundo/i.test(message)) {
      return [
        'Revisá los bucles del extractor y evitá recorrer repetidamente todo el HTML.',
        'Probá un extractor más pequeño: debe terminar en menos de un segundo.',
      ];
    }
    return [
      'Revisá el detalle del error y corregí el Script Extractor del sitio.',
      'Definí function extract(request, response) y devolvé un array de objetos, por ejemplo: return [{ titulo: $("title").text() }].',
      'Usá código sincrónico y datos serializables como JSON; no devuelvas Promises ni objetos de Cheerio.',
    ];
  }

  const httpStatus = /El sitio respondió con HTTP (\d{3})\b/i.exec(message)?.[1];
  if (httpStatus === '401' || httpStatus === '403') {
    return [
      'Comprobá que la URL sea pública y no requiera iniciar sesión.',
      'El sitio podría restringir solicitudes automatizadas. Revisá si ofrece una API o un acceso autorizado para obtener los datos.',
      'Si el rechazo persiste, pasá el sitio a Stop mientras revisás el acceso.',
    ];
  }
  if (httpStatus === '429') {
    return [
      'Aumentá el intervalo entre ejecuciones para reducir la frecuencia de solicitudes.',
      'Pasá el sitio a Stop y esperá antes de reactivarlo; respetá los límites que indique el sitio.',
    ];
  }
  if (httpStatus === '404' || httpStatus === '410') {
    return [
      'Abrí la URL configurada y verificá que la página siga existiendo.',
      'Corregí la URL del sitio si la página cambió de dirección.',
    ];
  }
  if (httpStatus && Number(httpStatus) >= 500) {
    return [
      'Comprobá si el sitio de origen está disponible; respondió con un error de servidor.',
      'Esperá una próxima ejecución. Si el error persiste, pasá el sitio a Stop y revisá la disponibilidad del origen.',
    ];
  }
  if (httpStatus) {
    return [
      'Verificá la URL configurada y los requisitos de acceso de la página.',
      `Revisá la respuesta HTTP ${httpStatus} del sitio de origen antes de volver a intentar.`,
    ];
  }
  if (/descarga del HTML superó los 5 segundos/i.test(message)) {
    return [
      'Comprobá que el sitio responda o que no tarde demasiado en responder.',
      'Probá una URL más liviana del mismo sitio o esperá una próxima ejecución. La descarga tiene un límite de 5 segundos.',
    ];
  }
  if (/URL.*(válida|HTTP o HTTPS)/i.test(message)) {
    return ['Revisá que la URL esté completa y comience con http:// o https://.'];
  }
  if (/No se pudo descargar el HTML/i.test(message)) {
    return [
      'Verificá que el servicio tenga conexión a Internet y pueda resolver el dominio del sitio.',
      'Comprobá la URL y si existen problemas de conexión o del certificado HTTPS del origen.',
    ];
  }
  return [
    'Revisá los problemas de las páginas enlazadas.',
    'Si el error se repite, pasá el sitio a Stop mientras revisás su configuración.',
  ];
}
