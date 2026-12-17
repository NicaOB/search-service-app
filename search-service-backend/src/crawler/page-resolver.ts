import { BadRequestException, GatewayTimeoutException } from '@nestjs/common';
import { load } from 'cheerio';
import { Script } from 'node:vm';

export function resolvePageLinks(html: string, url: string, rootUrl: string, script?: string): string[] {
  let links: string[];
  if (!script?.trim()) {
    links = load(html)('a[href]').map((_, element) => element.attribs.href).get();
  } else {
    try {
      const program = new Script(`'use strict'; (() => {
        ${script}
        if (typeof pageResolver !== 'function') throw new Error('Définí pageResolver(request, response).');
        const links = pageResolver(request, response);
        if (links && typeof links.then === 'function') {
          links.then(() => {}, () => {});
          throw new Error('El resolver debe ser sincrónico.');
        }
        if (!Array.isArray(links) || links.some(link => typeof link !== 'string'))
          throw new Error('El resolver debe devolver un array de strings.');
        return JSON.stringify(links);
      })()`, { filename: 'page-resolver.js' });
      // Trusted scripts, with the same execution limits as the extractor.
      const serialized: unknown = program.runInNewContext({ $: load(html), request: Object.freeze({ url }), response: Object.freeze({ body: html }) }, { timeout: 1000, microtaskMode: 'afterEvaluate' });
      const result: unknown = JSON.parse(String(serialized));
      if (!Array.isArray(result) || result.some(link => typeof link !== 'string')) throw new Error('Resultado inválido.');
      links = result as string[];
    } catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        throw new GatewayTimeoutException('El Page Resolver superó el límite de 1 segundo.');
      }
      const detail = error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Error desconocido.';
      throw new BadRequestException(`Page Resolver inválido: ${detail}`);
    }
  }
  const hostname = new URL(rootUrl).hostname;
  const resolved = new Set<string>();
  for (const link of links) {
    if (!link.trim()) continue;
    try {
      const target = new URL(link, url);
      if (!['http:', 'https:'].includes(target.protocol) || target.hostname !== hostname || target.username || target.password) continue;
      target.hash = '';
      resolved.add(target.href);
    } catch { /* Ignore malformed links. */ }
  }
  return [...resolved];
}
