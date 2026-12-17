import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AccountApiKeyService } from '../account-api-key/account-api-key.service.js';

@Injectable()
export class ApiKeyRotationSchedulerService {
  private readonly logger = new Logger(ApiKeyRotationSchedulerService.name);
  constructor(private readonly keys: AccountApiKeyService) {}

  @Cron(CronExpression.EVERY_MINUTE, { name: 'api-key-rotation', waitForCompletion: true })
  async checkDueRotations(): Promise<void> {
    try { await this.keys.rotateDueKeys(new Date()); }
    catch { this.logger.error('No se pudieron consultar las rotaciones de API Key pendientes.'); }
  }
}
