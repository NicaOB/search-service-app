import { load } from 'cheerio';
import { ScriptExtractorService } from './script-extractor.service.js';
import type { ExtractedData } from './script-extractor.service.js';
import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
} from '@nestjs/common';

@Injectable()
export class CrawlerService {
  constructor(private readonly scriptExtractor: ScriptExtractorService = new ScriptExtractorService()) {}

  extractDocuments(html: string, url: string, script: string): ExtractedData[] {
    return this.scriptExtractor.execute(script, html, url);
  }

  extractTitle(html: string): string {
    const $ = load(html);
    return $('title').first().text().trim();
  }

  async downloadHtml(url: string, allowedHostname?: string): Promise<string> {
    return (await this.downloadPage(url, allowedHostname)).html;
  }

  async downloadPage(url: string, allowedHostname?: string): Promise<{ html: string; url: string }> {
    let target: URL;
    try {
      target = new URL(url);
    } catch {
      throw new BadRequestException('La URL de descarga no es válida.');
    }
    if (!['http:', 'https:'].includes(target.protocol)) {
      throw new BadRequestException('La URL debe utilizar HTTP o HTTPS.');
    }

    const signal = AbortSignal.timeout(5000);
    try {
      let response = await fetch(target, { signal, ...(allowedHostname ? { redirect: 'manual' } : {}) });
      if (allowedHostname) {
        let redirects = 0;
        while ([301, 302, 303, 307, 308].includes(response.status)) {
          const location = response.headers.get('location');
          await response.body?.cancel();
          if (!location || redirects++ >= 10) throw new BadGatewayException('Redirección inválida o demasiadas redirecciones.');
          target = new URL(location, target);
          if (!['http:', 'https:'].includes(target.protocol) || target.hostname !== allowedHostname || target.username || target.password) {
            throw new BadGatewayException('El sitio intentó redirigir a un dominio externo o una URL no permitida.');
          }
          response = await fetch(target, { signal, redirect: 'manual' });
        }
      }
      if (!response.ok) {
        // Release the connection without downloading an unsuccessful response body.
        await response.body?.cancel();
        throw new BadGatewayException(`El sitio respondió con HTTP ${response.status}.`);
      }
      // Await inside the try so errors/timeouts while reading the body are handled too.
      return { html: await response.text(), url: response.url || target.href };
    } catch (error) {
      if (signal.aborted) {
        throw new GatewayTimeoutException('La descarga del HTML superó los 5 segundos.');
      }
      if (error instanceof BadGatewayException) throw error;
      throw new BadGatewayException('No se pudo descargar el HTML del sitio.');
    }
  }
}
