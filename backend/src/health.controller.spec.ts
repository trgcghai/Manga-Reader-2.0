import { Cache } from '@nestjs/cache-manager';
import { DataSource } from 'typeorm';
import { FileService } from './modules/file/file.service';
import { HealthController } from './health.controller';

function createController() {
  const database = {
    isInitialized: true,
    query: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
  };
  const cache = {
    set: jest.fn().mockResolvedValue('ok'),
    get: jest.fn().mockResolvedValue('ok'),
  };
  const storage = {
    checkStorageAccess: jest.fn().mockResolvedValue(undefined),
  };
  const controller = new HealthController(
    database as unknown as DataSource,
    cache as unknown as Cache,
    storage as unknown as FileService,
  );
  return { controller, database, cache, storage };
}

describe('HealthController', () => {
  afterEach(() => jest.useRealTimers());

  it('checks all dependencies and returns a healthy report', async () => {
    const { controller, database } = createController();
    await expect(controller.getHealth()).resolves.toEqual({
      status: 'ok',
      postgres: 'connected',
      redis: 'connected',
      storage: 'connected',
    });
    expect(database.query).toHaveBeenCalledWith('SELECT 1');
  });

  it('reports Redis failure without losing database and storage results', async () => {
    const { controller, cache } = createController();
    cache.set.mockRejectedValue(new Error('Connection refused'));
    await expect(controller.getHealth()).resolves.toEqual({
      status: 'degraded',
      postgres: 'connected',
      redis: 'failed',
      storage: 'connected',
    });
  });

  it('checks the other dependencies even when PostgreSQL is not initialized', async () => {
    const { controller, database, storage } = createController();
    database.isInitialized = false;
    await expect(controller.getHealth()).resolves.toEqual({
      status: 'degraded',
      postgres: 'failed',
      redis: 'connected',
      storage: 'connected',
    });
    expect(storage.checkStorageAccess).toHaveBeenCalledTimes(1);
    expect(database.query).not.toHaveBeenCalled();
  });

  it('reports all failures without exposing connection details', async () => {
    const { controller, database, cache, storage } = createController();
    database.query.mockRejectedValue(new Error('Database credentials'));
    cache.get.mockResolvedValue(undefined);
    storage.checkStorageAccess.mockRejectedValue(
      new Error('AccessDenied: private details'),
    );
    await expect(controller.getHealth()).resolves.toEqual({
      status: 'degraded',
      postgres: 'failed',
      redis: 'failed',
      storage: 'failed',
    });
  });

  it('bounds stalled checks to three seconds and avoids queuing more Redis operations', async () => {
    jest.useFakeTimers();
    const { controller, cache, storage } = createController();
    let finishRedis!: () => void;
    cache.set.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishRedis = resolve;
        }),
    );
    const result = controller.getHealth();
    await jest.advanceTimersByTimeAsync(3000);
    await expect(result).resolves.toEqual({
      status: 'degraded',
      postgres: 'connected',
      redis: 'failed',
      storage: 'connected',
    });
    expect(storage.checkStorageAccess).toHaveBeenCalledTimes(1);
    await expect(controller.getHealth()).resolves.toMatchObject({
      redis: 'failed',
    });
    expect(cache.set).toHaveBeenCalledTimes(1);
    finishRedis();
    await jest.advanceTimersByTimeAsync(0);
    await expect(controller.getHealth()).resolves.toMatchObject({
      status: 'ok',
      redis: 'connected',
    });
  });

  it('bounds all stalled checks concurrently and aborts storage requests', async () => {
    jest.useFakeTimers();
    const { controller, database, cache, storage } = createController();
    database.query.mockImplementation(() => new Promise(() => {}));
    cache.set.mockImplementation(() => new Promise(() => {}));
    storage.checkStorageAccess.mockImplementation(() => new Promise(() => {}));
    const result = controller.getHealth();
    await jest.advanceTimersByTimeAsync(3000);
    await expect(result).resolves.toEqual({
      status: 'degraded',
      postgres: 'failed',
      redis: 'failed',
      storage: 'failed',
    });
    expect(storage.checkStorageAccess).toHaveBeenCalledWith(
      expect.objectContaining({ aborted: true }),
    );
  });
});
