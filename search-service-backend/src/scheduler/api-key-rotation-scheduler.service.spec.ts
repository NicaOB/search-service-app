import { Logger } from '@nestjs/common';
import { ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';
import { AccountApiKeyService } from '../account-api-key/account-api-key.service.js';
import { ApiKeyRotationSchedulerService } from './api-key-rotation-scheduler.service.js';

describe('Scheduler de rotación automática de claves', () => {
  let module: TestingModule;
  const keys = { rotateDueKeys: vi.fn() };
  beforeEach(async () => {
    keys.rotateDueKeys.mockReset().mockResolvedValue(0);
    module = await Test.createTestingModule({
      imports: [ScheduleModule.forRoot()],
      providers: [ApiKeyRotationSchedulerService, { provide: AccountApiKeyService, useValue: keys }],
    }).compile();
    await module.init();
  });
  afterEach(async () => { await module.close(); vi.restoreAllMocks(); vi.useRealTimers(); });

  it('registra una revisión cada minuto evitando superposiciones', () => {
    const job = module.get(SchedulerRegistry).getCronJob('api-key-rotation');
    expect(job.cronTime.source).toBe('*/1 * * * *');
    expect(job.waitForCompletion).toBe(true);
    expect(keys.rotateDueKeys).not.toHaveBeenCalled();
  });

  it('el cron invoca las rotaciones con la fecha actual', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-16T12:00:10Z'));
    const job = module.get(SchedulerRegistry).getCronJob('api-key-rotation');
    await job.stop();
    job.start();
    await vi.advanceTimersByTimeAsync(50_000);
    expect(keys.rotateDueKeys).toHaveBeenCalledWith(new Date('2026-12-16T12:01:00Z'));
  });

  it('una revisión fallida no impide la siguiente ni registra material sensible', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    keys.rotateDueKeys.mockRejectedValueOnce(new Error('Sensitive details'));
    const scheduler = module.get(ApiKeyRotationSchedulerService);
    await expect(scheduler.checkDueRotations()).resolves.toBeUndefined();
    await scheduler.checkDueRotations();
    expect(keys.rotateDueKeys).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain('Sensitive details');
  });
});
