import { resolvePageLinks } from './page-resolver.js';

describe('Page Resolver', () => {
  const url = 'https://example.com/catalog/';
  it('resuelve relativos, elimina fragmentos y duplicados y descarta externos y protocolos inválidos', () => {
    const html = '<a href="item#x"></a><a href="item#y"></a><a href="/other"></a><a href="https://social.com"></a><a href="mailto:a@example.com"></a><a href="https://sub.example.com"></a><a href="javascript:void(0)"></a>';
    expect(resolvePageLinks(html, url, url)).toEqual([`${url}item`, 'https://example.com/other']);
  });
  it('el resolver personalizado reemplaza la selección predeterminada', () => {
    expect(resolvePageLinks('<a href="/ignored"></a>', url, url, 'function pageResolver(request, response) { return ["chosen", request.url, "https://other.com"]; }'))
      .toEqual([`${url}chosen`, url]);
  });
  it.each([
    'const x = 1;',
    'function pageResolver() { return "x"; }',
    'function pageResolver() { return [1]; }',
    'async function pageResolver() { return []; }',
  ])('rechaza contratos inválidos: %s', script => {
    expect(() => resolvePageLinks('', url, url, script)).toThrow('Page Resolver inválido');
  });
  it('limita el tiempo de ejecución', () => {
    expect(() => resolvePageLinks('', url, url, 'function pageResolver() { while (true) {} }')).toThrow('1 segundo');
  });
});
