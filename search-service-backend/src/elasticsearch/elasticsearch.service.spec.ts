import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { vi } from 'vitest';
import { Client } from '@elastic/elasticsearch';
import { ElasticsearchService } from './elasticsearch.service.js';
import { ElasticsearchModule } from './elasticsearch.module.js';

const transport = vi.hoisted(() => ({ info: vi.fn(), close: vi.fn() }));
vi.mock('@elastic/elasticsearch', () => ({
  Client: vi.fn(class {
    info = transport.info;
    close = transport.close;
  }),
}));

const settings = { ELASTICSEARCH_NODE: 'http://127.0.0.1:9200', ELASTICSEARCH_USERNAME: 'elastic', ELASTICSEARCH_PASSWORD: 'test-only-password' };

describe('Conexión NestJS → Elasticsearch', () => {
  let service: ElasticsearchService;
  const log = vi.fn();
  const warn = vi.fn();
  beforeEach(() => {
    vi.clearAllMocks();
    transport.info.mockReset().mockResolvedValue({ cluster_name: 'search-service-local', version: { number: '9.6.0' } });
    transport.close.mockReset().mockResolvedValue(undefined);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(log);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(warn);
    service = new ElasticsearchService(new ConfigService(settings, { skipProcessEnv: true }));
  });
  afterEach(async () => { await service.onApplicationShutdown(); vi.restoreAllMocks(); });

  it('utiliza credenciales internas, timeout de 5 segundos y no reintenta automáticamente', async () => {
    await expect(service.checkConnection()).resolves.toEqual({ clusterName: 'search-service-local', version: '9.6.0' });
    expect(Client).toHaveBeenCalledWith({ node: settings.ELASTICSEARCH_NODE,
      auth: { username: settings.ELASTICSEARCH_USERNAME, password: settings.ELASTICSEARCH_PASSWORD }, requestTimeout: 5000, maxRetries: 0 });
  });

  it('reutiliza un único cliente entre llamadas', async () => {
    expect(service.getClient()).toBe(service.getClient());
    await service.checkConnection();
    await service.checkConnection();
    expect(Client).toHaveBeenCalledTimes(1);
    expect(transport.info).toHaveBeenCalledTimes(2);
  });

  it.each(['ELASTICSEARCH_NODE', 'ELASTICSEARCH_USERNAME', 'ELASTICSEARCH_PASSWORD'] as const)(
    'informa configuración faltante: %s', async field => {
      const config = new ConfigService({ ...settings, [field]: '' }, { skipProcessEnv: true });
      const missing = new ElasticsearchService(config);
      await expect(missing.checkConnection()).rejects.toMatchObject({ status: 503 });
      await expect(missing.onModuleInit()).resolves.toBeUndefined();
      expect(Client).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledTimes(1);
    },
  );

  it.each(['not-a-url', 'ftp://example.com', 'http://user:secret@example.com'])(
    'rechaza una URL inválida o con credenciales incorporadas: %s', async node => {
      const invalid = new ElasticsearchService(new ConfigService({ ...settings, ELASTICSEARCH_NODE: node }, { skipProcessEnv: true }));
      await expect(invalid.checkConnection()).rejects.toMatchObject({ status: 503 });
      expect(Client).not.toHaveBeenCalled();
    },
  );

  it.each(['ECONNREFUSED', 'Timeout', 'Unauthorized'])(
    'maneja errores de conexión sin exponer datos internos: %s', async reason => {
      transport.info.mockRejectedValue(new Error(`${reason}: ${settings.ELASTICSEARCH_PASSWORD}`));
      await expect(service.checkConnection()).rejects.toMatchObject({ status: 503 });
      await expect(service.onModuleInit()).resolves.toBeUndefined();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(warn.mock.calls)).not.toContain(settings.ELASTICSEARCH_PASSWORD);
    },
  );

  it('permite volver a comprobar la conexión después de un fallo', async () => {
    transport.info.mockRejectedValueOnce(new Error('Temporal'));
    await expect(service.checkConnection()).rejects.toMatchObject({ status: 503 });
    await expect(service.checkConnection()).resolves.toHaveProperty('clusterName', 'search-service-local');
    expect(Client).toHaveBeenCalledTimes(1);
  });

  it('registra la conexión exitosa sin contraseñas', async () => {
    await service.onModuleInit();
    expect(log).toHaveBeenCalledWith('Elasticsearch conectado: search-service-local (versión 9.6.0).');
    expect(warn).not.toHaveBeenCalled();
  });

  it('libera conexiones al cerrar el contexto y no crea cliente solo para cerrarlo', async () => {
    await service.onApplicationShutdown();
    expect(transport.close).not.toHaveBeenCalled();
    service.getClient();
    await service.onApplicationShutdown();
    expect(transport.close).toHaveBeenCalledTimes(1);
  });

  it('el módulo exporta un servicio inyectable y comprueba al iniciar el contexto', async () => {
    const module = await Test.createTestingModule({ imports: [ElasticsearchModule] })
      .overrideProvider(ConfigService).useValue(new ConfigService(settings, { skipProcessEnv: true })).compile();
    await module.init();
    expect(module.get(ElasticsearchService)).toBeInstanceOf(ElasticsearchService);
    expect(transport.info).toHaveBeenCalledTimes(1);
    await module.close();
    expect(transport.close).toHaveBeenCalledTimes(1);
  });
});
