import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { CrawlerModule } from './crawler.module.js';
import { CrawlerService } from './crawler.service.js';

describe('CrawlerService', () => {
  const service = new CrawlerService();
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it.each([
    ['<html><head><title>Mi sitio</title></head></html>', 'Mi sitio'],
    ['<title>  Noticias &amp; novedades  </title>', 'Noticias & novedades'],
    ['<title>Primero</title><title>Segundo</title>', 'Primero'],
    ['<h1>Sin elemento title</h1>', ''],
    ['<title>   </title>', ''],
    ['', ''],
  ])('extrae el primer título o devuelve texto vacío: %s', (html, expected) => {
    expect(service.extractTitle(html)).toBe(expected);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('permite descargar HTML y luego extraer su título', async () => {
    fetchMock.mockResolvedValue(new Response('<html><head><title>Ejemplo</title></head></html>'));
    const html = await service.downloadHtml('https://example.com');
    expect(service.extractTitle(html)).toBe('Ejemplo');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('se puede inyectar desde CrawlerModule', async () => {
    const module = await Test.createTestingModule({ imports: [CrawlerModule] }).compile();
    expect(module.get(CrawlerService)).toBeInstanceOf(CrawlerService);
    await module.close();
  });

  it.each(['http://example.com', 'https://example.com'])('devuelve el HTML de %s', async url => {
    const html = '<!doctype html><html><h1>Información</h1></html>';
    fetchMock.mockResolvedValue(new Response(html));
    await expect(service.downloadHtml(url)).resolves.toBe(html);
    expect(fetchMock).toHaveBeenCalledWith(new URL(url), { signal: expect.any(AbortSignal) });
  });

  it.each(['invalid', '', 'ftp://example.com', 'file:///tmp/page.html'])(
    'rechaza URLs inválidas o protocolos no HTTP: %s', async url => {
      await expect(service.downloadHtml(url)).rejects.toMatchObject({ status: 400 });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([404, 500])('informa el error HTTP %s y cancela el cuerpo', async status => {
    const response = new Response('Error remoto', { status });
    const cancel = vi.spyOn(response.body!, 'cancel');
    fetchMock.mockResolvedValue(response);
    await expect(service.downloadHtml('https://example.com')).rejects.toMatchObject({ status: 502, message: `El sitio respondió con HTTP ${status}.` });
    expect(cancel).toHaveBeenCalled();
  });

  it('maneja errores de conexión', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));
    await expect(service.downloadHtml('https://example.com')).rejects.toMatchObject({ status: 502 });
  });

  it('maneja errores durante la lectura del cuerpo', async () => {
    const response = new Response('');
    vi.spyOn(response, 'text').mockRejectedValue(new Error('Connection interrupted'));
    fetchMock.mockResolvedValue(response);
    await expect(service.downloadHtml('https://example.com')).rejects.toMatchObject({ status: 502 });
  });

  it.each(['headers', 'body'])('aborta a los 5 segundos mientras espera %s', async stage => {
    vi.useFakeTimers();
    // Native AbortSignal.timeout uses native timers; make its clock controllable here.
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(milliseconds => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), milliseconds);
      return controller.signal;
    });
    fetchMock.mockImplementation((_url, options) => {
      const signal = options!.signal!;
      const waitForAbort = () => new Promise<string>((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
      if (stage === 'body') {
        const response = new Response('');
        vi.spyOn(response, 'text').mockImplementation(waitForAbort);
        return Promise.resolve(response);
      }
      return waitForAbort().then(() => new Response(''));
    });
    const pending = service.downloadHtml('https://example.com');
    const assertion = expect(pending).rejects.toMatchObject({ status: 504 });
    await vi.advanceTimersByTimeAsync(4999);
    expect(timeout).toHaveBeenCalledWith(5000);
    await vi.advanceTimersByTimeAsync(1);
    await assertion;
  });
});
