import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Controller, Get, Inject } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { type Cache } from 'cache-manager';
import { DataSource } from 'typeorm';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { FileService } from './modules/file/file.service';

type DependencyStatus = 'connected' | 'failed';
type Dependency = 'postgres' | 'redis' | 'storage';
const CHECK_TIMEOUT_MS = 3000;

@ApiTags('Health')
@Controller('health')
export class HealthController {
  // Reuse ongoing probes so polling cannot queue unlimited work on an offline client.
  private readonly checks = new Map<Dependency, Promise<DependencyStatus>>();

  constructor(
    private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    private readonly fileService: FileService,
  ) {}

  @SkipThrottle()
  @Get()
  @ApiOperation({ summary: 'Report connectivity for every dependency' })
  @ApiResponse({
    status: 200,
    description:
      'Health report; status is ok or degraded, and each dependency is connected or failed',
  })
  async getHealth() {
    const [postgres, redis, storage] = await Promise.all([
      this.check('postgres', async () => {
        if (!this.dataSource.isInitialized) throw new Error('Not initialized');
        await this.dataSource.query('SELECT 1');
      }),
      this.check('redis', async (signal) => {
        await this.cacheManager.set('health_check', 'ok', 5000);
        if (signal.aborted) return;
        if ((await this.cacheManager.get('health_check')) !== 'ok') {
          throw new Error('Cache read-back failed');
        }
      }),
      this.check('storage', (signal) =>
        this.fileService.checkStorageAccess(signal),
      ),
    ]);

    return {
      status: [postgres, redis, storage].every((value) => value === 'connected')
        ? 'ok'
        : 'degraded',
      postgres,
      redis,
      storage,
    };
  }

  private check(
    name: Dependency,
    probe: (signal: AbortSignal) => Promise<unknown>,
  ): Promise<DependencyStatus> {
    const existing = this.checks.get(name);
    if (existing) return existing;

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<DependencyStatus>((resolve) => {
      timer = setTimeout(() => {
        resolve('failed');
        controller.abort();
      }, CHECK_TIMEOUT_MS);
    });
    const operation = Promise.resolve()
      .then(() => probe(controller.signal))
      .then<DependencyStatus, DependencyStatus>(
        () => 'connected',
        () => 'failed',
      )
      .finally(() => {
        // Keep a timed-out result until uncancellable Redis/DB work actually settles.
        this.checks.delete(name);
      });
    const report = Promise.race([operation, deadline]).finally(() =>
      clearTimeout(timer),
    );
    this.checks.set(name, report);
    return report;
  }
}
