import { INestApplication } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { FileService } from '../src/modules/file/file.service';
import { HealthController } from '../src/health.controller';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';

describe('Health endpoint (e2e)', () => {
  let app: INestApplication<App>;
  const fileServiceMock = {
    checkStorageAccess: jest.fn().mockResolvedValue(undefined),
  };
  const cacheMock = {
    set: jest.fn().mockResolvedValue(undefined),
    get: jest.fn().mockResolvedValue('ok'),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        {
          provide: DataSource,
          useValue: {
            isInitialized: true,
            query: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
          },
        },
        {
          provide: CACHE_MANAGER,
          useValue: cacheMock,
        },
        { provide: FileService, useValue: fileServiceMock },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalInterceptors(new ResponseInterceptor());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns ok', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({
          success: true,
          data: {
            status: 'ok',
            postgres: 'connected',
            redis: 'connected',
            storage: 'connected',
          },
          timestamp: expect.any(String) as unknown,
        });
      });
  });

  it('GET /health returns a complete degraded report without exposing storage provider errors', () => {
    fileServiceMock.checkStorageAccess.mockRejectedValueOnce(
      new Error('AccessDenied: sensitive provider details'),
    );

    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({
          success: true,
          data: {
            status: 'degraded',
            postgres: 'connected',
            redis: 'connected',
            storage: 'failed',
          },
          timestamp: expect.any(String) as unknown,
        });
        expect(JSON.stringify(body)).not.toContain('AccessDenied');
      });
  });

  it('GET /health reports Redis failure and still returns storage status', () => {
    cacheMock.set.mockRejectedValueOnce(new Error('Connection refused'));
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toEqual({
          success: true,
          data: {
            status: 'degraded',
            postgres: 'connected',
            redis: 'failed',
            storage: 'connected',
          },
          timestamp: expect.any(String) as unknown,
        });
      });
  });
});
