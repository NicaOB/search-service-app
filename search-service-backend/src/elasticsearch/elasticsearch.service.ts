import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { OnApplicationShutdown, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@elastic/elasticsearch';

@Injectable()
export class ElasticsearchService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(ElasticsearchService.name);
  private client?: Client;

  constructor(private readonly config: ConfigService) {}

  getClient(): Client {
    if (this.client) return this.client;
    const node = this.config.get<string>('ELASTICSEARCH_NODE');
    const username = this.config.get<string>('ELASTICSEARCH_USERNAME');
    const password = this.config.get<string>('ELASTICSEARCH_PASSWORD');
    if (!node || !username || !password) {
      throw new ServiceUnavailableException('Falta configurar ELASTICSEARCH_NODE, ELASTICSEARCH_USERNAME o ELASTICSEARCH_PASSWORD.');
    }
    try {
      const url = new URL(node);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('Invalid URL');
    } catch {
      throw new ServiceUnavailableException('ELASTICSEARCH_NODE debe ser una URL HTTP/HTTPS sin credenciales incorporadas.');
    }
    this.client = new Client({
      node, auth: { username, password }, requestTimeout: 5000, maxRetries: 0,
    });
    return this.client;
  }

  async checkConnection(): Promise<{ clusterName: string; version: string }> {
    const client = this.getClient();
    try {
      const info = await client.info();
      return { clusterName: info.cluster_name, version: info.version.number };
    } catch {
      // Transport errors may include connection details and credentials: never forward them.
      throw new ServiceUnavailableException('No se pudo conectar con Elasticsearch. Revisá el servicio y sus credenciales.');
    }
  }

  async onModuleInit(): Promise<void> {
    try {
      const info = await this.checkConnection();
      this.logger.log(`Elasticsearch conectado: ${info.clusterName} (versión ${info.version}).`);
    } catch {
      this.logger.warn('Elasticsearch no está disponible o su configuración es inválida. El backend continuará funcionando.');
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await this.client?.close();
    this.client = undefined;
  }
}
