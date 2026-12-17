import { ScriptExtractorService } from './script-extractor.service.js';
import { CrawlerService } from './crawler.service.js';

describe('ScriptExtractorService (scripts de administradores de confianza)', () => {
  const executor = new ScriptExtractorService();
  const html = '<title>Noticias &amp; novedades</title><h1>Hola</h1><p class="price">$25</p>';
  const url = 'https://example.com/noticias';

  it('ejecuta el contrato extract(request, response) con Cheerio y devuelve datos independientes del VM', () => {
    const result = executor.execute(`function extract(request, response) {
      return [{ title: $('title').text(), url: request.url, html: response.body, price: $('.price').text() }];
    }`, html, url);
    expect(result).toEqual([{ title: 'Noticias & novedades', url, html, price: '$25' }]);
    expect(Object.getPrototypeOf(result)).toBe(Array.prototype);
    expect(Object.getPrototypeOf(result[0])).toBe(Object.prototype);
  });

  it('permite múltiples documentos y objetos JSON anidados', () => {
    expect(executor.execute('function extract() { return [{ price: 25, tags: ["a"], info: { active: true }, value: null }, {}]; }', html, url))
      .toEqual([{ price: 25, tags: ['a'], info: { active: true }, value: null }, {}]);
  });

  it('acepta cero documentos', () => {
    expect(executor.execute('function extract() { return []; }', html, url)).toEqual([]);
  });

  it.each([
    '', '   ', 'const title = "Sin extract";', 'function extract( {',
    'function extract() { throw new Error("Falla del script"); }',
    'function extract() { return null; }', 'function extract() { return {}; }',
    'function extract() { return [1]; }', 'function extract() { return [null]; }',
    'function extract() { return [[]]; }', 'function extract() { return [new Date()]; }',
    'function extract() { return new Array(1); }',
    'function extract() { const item = {}; item.self = item; return [item]; }',
    'function extract() { return [{ value: 1n }]; }',
    'async function extract() { return []; }',
    'async function extract() { throw new Error("Async error"); }',
    'function extract() { return [{ toJSON() { return null; } }]; }',
  ])('rechaza scripts o resultados inválidos: %s', script => {
    expect(() => executor.execute(script, html, url)).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('controla errores lanzados como texto', () => {
    expect(() => executor.execute('function extract() { throw "error"; }', html, url))
      .toThrow(expect.objectContaining({ status: 400 }));
  });

  it.each([
    'while (true) {} function extract() { return []; }',
    'function extract() { while (true) {} }',
    'function extract() { return [{ get title() { while (true) {} } }]; }',
  ])('interrumpe bucles en inicialización, extracción o serialización', script => {
    expect(() => executor.execute(script, html, url)).toThrow(expect.objectContaining({ status: 504 }));
  });

  it('crea un contexto y un DOM nuevos en cada ejecución', () => {
    executor.execute('function extract() { globalThis.marker = true; $("h1").text("Modificado"); return []; }', html, url);
    expect(executor.execute('function extract() { return [{ title: $("h1").text(), marker: typeof marker }]; }', html, url))
      .toEqual([{ title: 'Hola', marker: 'undefined' }]);
  });

  it('no expone directamente process, require, fetch ni timers', () => {
    expect(executor.execute('function extract() { return [{ process: typeof process, require: typeof require, fetch: typeof fetch, timer: typeof setTimeout }]; }', html, url))
      .toEqual([{ process: 'undefined', require: 'undefined', fetch: 'undefined', timer: 'undefined' }]);
  });

  it('está disponible a través de CrawlerService sin descargar otra vez el HTML', () => {
    const crawler = new CrawlerService(executor);
    expect(crawler.extractDocuments(html, url, 'function extract(request) { return [{ title: $("h1").text(), url: request.url }]; }'))
      .toEqual([{ title: 'Hola', url }]);
  });
});
