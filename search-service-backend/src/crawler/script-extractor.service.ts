import { BadRequestException, GatewayTimeoutException, Injectable } from '@nestjs/common';
import { load } from 'cheerio';
import { Script } from 'node:vm';

export type ExtractedData = Record<string, unknown>;

@Injectable()
export class ScriptExtractorService {
  // Trusted administrator scripts only. node:vm is not a security boundary.
  execute(script: string, html: string, url: string): ExtractedData[] {
    if (!script.trim()) throw new BadRequestException('El Script Extractor no puede estar vacío.');

    try {
      const program = new Script(`
        'use strict';
        (() => {
          ${script}
          if (typeof extract !== 'function') {
            throw new Error('El script debe definir extract(request, response).');
          }
          const documents = extract(request, response);
          if (documents && typeof documents.then === 'function') {
            documents.then(() => {}, () => {});
            throw new Error('extract debe ser sincrónica; no se admiten Promises.');
          }
          if (!Array.isArray(documents)) {
            throw new Error('extract debe devolver un array de objetos.');
          }
          for (let i = 0; i < documents.length; i++) {
            const document = documents[i];
            if (document === null || typeof document !== 'object' || Array.isArray(document) ||
                (Object.getPrototypeOf(document) !== Object.prototype && Object.getPrototypeOf(document) !== null)) {
              throw new Error('Cada documento debe ser un objeto de datos.');
            }
          }
          return JSON.stringify(documents);
        })()
      `, { filename: 'script-extractor.js' });

      // Invocation, validation and serialization all run under the same timeout.
      const serialized: unknown = program.runInNewContext({
        $: load(html),
        request: Object.freeze({ url }),
        response: Object.freeze({ body: html }),
      }, { timeout: 1000, microtaskMode: 'afterEvaluate' });
      if (typeof serialized !== 'string') throw new Error('El script debe devolver documentos serializables.');
      const result: unknown = JSON.parse(serialized);
      if (!Array.isArray(result) || result.some(item => item === null || typeof item !== 'object' || Array.isArray(item))) {
        throw new Error('El resultado serializado debe ser un array de objetos.');
      }
      return result as ExtractedData[];
    } catch (error) {
      // VM errors belong to another realm; instanceof Error is not reliable here.
      if (error && typeof error === 'object' && 'code' in error && error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        throw new GatewayTimeoutException('El Script Extractor superó el límite de 1 segundo.');
      }
      const detail = error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
        ? error.message : 'Error durante la ejecución.';
      throw new BadRequestException(`Script Extractor inválido: ${detail}`);
    }
  }
}
