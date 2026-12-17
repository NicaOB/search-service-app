import { ConflictException, Logger, NotFoundException } from '@nestjs/common';
import { ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import type { TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { vi } from 'vitest';
import { SitesService } from '../sites/sites.service.js';
import { CrawlExecutionService } from '../crawler/crawl-execution.service.js';
import { SchedulerService } from './scheduler.service.js';

const first = { _id: new Types.ObjectId(), ownerId: 'auth0|alice' };
const second = { _id: new Types.ObjectId(), ownerId: 'auth0|bob' };

describe('Scheduler: verificación por minuto', () => {
  let module: TestingModule;
  let scheduler: SchedulerService;
  const sites = { findDueForExecution: vi.fn() };
  const execution = { crawlSite: vi.fn() };
  const logError = vi.fn();

  beforeEach(async () => {
    vi.resetAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(logError);
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});
    sites.findDueForExecution.mockResolvedValue([]);
    execution.crawlSite.mockResolvedValue({ status: 'COMPLETED' });
    module = await Test.createTestingModule({
      imports: [ScheduleModule.forRoot()],
      providers: [SchedulerService,
        { provide: SitesService, useValue: sites },
        { provide: CrawlExecutionService, useValue: execution },
      ],
    }).compile();
    await module.init();
    scheduler = module.get(SchedulerService);
  });
  afterEach(async () => {
    await module.close();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('registra una única tarea cada minuto con espera solo de la verificación', () => {
    const jobs = module.get(SchedulerRegistry).getCronJobs();
    expect(jobs.size).toBe(1);
    const job = jobs.get('crawler-scheduler')!;
    expect(job.cronTime.source).toBe('*/1 * * * *');
    expect(job.waitForCompletion).toBe(true);
    expect(sites.findDueForExecution).not.toHaveBeenCalled();
  });

  it('el cron dispara la verificación al comenzar el siguiente minuto', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-14T12:00:10Z'));
    const job = module.get(SchedulerRegistry).getCronJob('crawler-scheduler');
    await job.stop();
    job.start();
    await vi.advanceTimersByTimeAsync(49_999);
    expect(sites.findDueForExecution).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(sites.findDueForExecution).toHaveBeenCalledTimes(1);
    expect(sites.findDueForExecution).toHaveBeenCalledWith(new Date('2026-12-14T12:01:00Z'));
  });

  it('sin pendientes no ejecuta ningún crawler', async () => {
    await scheduler.checkDueSites();
    expect(execution.crawlSite).not.toHaveBeenCalled();
    expect(sites.findDueForExecution).toHaveBeenCalledWith(expect.any(Date));
  });

  it('usa el propietario de cada sitio y exige que siga pendiente al reservar', async () => {
    sites.findDueForExecution.mockResolvedValue([first, second]);
    await scheduler.checkDueSites();
    await scheduler.onModuleDestroy();
    expect(execution.crawlSite).toHaveBeenCalledWith(first._id.toHexString(), first.ownerId, true);
    expect(execution.crawlSite).toHaveBeenCalledWith(second._id.toHexString(), second.ownerId, true);
    expect(execution.crawlSite).toHaveBeenCalledTimes(2);
  });

  it('un sitio lento no impide otro trabajo ni la siguiente verificación y no se relanza', async () => {
    let finish!: (result: object) => void;
    const pending = new Promise<object>(resolve => { finish = resolve; });
    sites.findDueForExecution.mockResolvedValue([first, second]);
    execution.crawlSite.mockImplementation((id: string) => id === first._id.toHexString() ? pending : Promise.resolve({}));
    try {
      await scheduler.checkDueSites();
      expect(execution.crawlSite).toHaveBeenCalledTimes(2);
      sites.findDueForExecution.mockResolvedValue([first]);
      await scheduler.checkDueSites();
      expect(sites.findDueForExecution).toHaveBeenCalledTimes(2);
      expect(execution.crawlSite).toHaveBeenCalledTimes(2);
    } finally { finish({}); }
    await scheduler.onModuleDestroy();
  });

  it('un fallo no impide ejecutar otros sitios y se maneja sin rechazos sueltos', async () => {
    sites.findDueForExecution.mockResolvedValue([first, second]);
    const failure = new Error('Falló el extractor');
    execution.crawlSite.mockRejectedValueOnce(failure).mockResolvedValueOnce({});
    await scheduler.checkDueSites();
    await scheduler.onModuleDestroy();
    expect(execution.crawlSite).toHaveBeenCalledTimes(2);
    expect(logError).toHaveBeenCalledWith(expect.stringContaining(first._id.toHexString()), failure);
  });

  it.each([new ConflictException(), new NotFoundException()])('omite conflictos o sitios eliminados sin tratarlos como fallos del crawler', async error => {
    sites.findDueForExecution.mockResolvedValue([first]);
    execution.crawlSite.mockRejectedValue(error);
    await scheduler.checkDueSites();
    await scheduler.onModuleDestroy();
    expect(logError).not.toHaveBeenCalled();
  });

  it('si falla consultar MongoDB, registra el error y vuelve a consultar en el próximo intento', async () => {
    const failure = new Error('MongoDB no disponible');
    sites.findDueForExecution.mockRejectedValueOnce(failure).mockResolvedValueOnce([second]);
    await scheduler.checkDueSites();
    await scheduler.checkDueSites();
    await scheduler.onModuleDestroy();
    expect(logError).toHaveBeenCalledWith(expect.any(String), failure);
    expect(execution.crawlSite).toHaveBeenCalledTimes(1);
  });

  it('al cerrar espera los trabajos iniciados y deja de admitir nuevos', async () => {
    let finish!: (result: object) => void;
    sites.findDueForExecution.mockResolvedValue([first]);
    execution.crawlSite.mockReturnValue(new Promise<object>(resolve => { finish = resolve; }));
    await scheduler.checkDueSites();
    let closed = false;
    const closing = scheduler.onModuleDestroy().then(() => { closed = true; });
    try {
      await scheduler.checkDueSites();
      expect(closed).toBe(false);
      expect(sites.findDueForExecution).toHaveBeenCalledTimes(1);
    } finally { finish({}); }
    await closing;
    expect(closed).toBe(true);
  });
});
