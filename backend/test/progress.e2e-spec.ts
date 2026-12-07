import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { ProgressModule } from '../src/modules/progress/progress.module';
import { ProgressService } from '../src/modules/progress/progress.service';

describe('Progress API validation', () => {
  let app: INestApplication<App>;
  const service = {
    save: jest.fn().mockResolvedValue({ saved: true }),
    mark: jest.fn().mockResolvedValue({ saved: true }),
  };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [ProgressModule] })
      .overrideProvider(ProgressService)
      .useValue(service)
      .compile();
    app = module.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  it('accepts zero-based page positions', async () => {
    await request(app.getHttpServer())
      .put('/progress/translations/1')
      .send({ page: 0, totalPages: 20, completed: false })
      .expect(200);
    expect(service.save).toHaveBeenCalledWith(1, {
      page: 0,
      totalPages: 20,
      completed: false,
    });
  });
  it.each([
    { page: -1, totalPages: 20, completed: false },
    { page: 1.5, totalPages: 20, completed: false },
    { page: 0, totalPages: 0, completed: false },
    { page: 0, totalPages: 20, completed: 'false' },
  ])('rejects invalid progress %j', async (payload) => {
    await request(app.getHttpServer())
      .put('/progress/translations/1')
      .send(payload)
      .expect(400);
  });
  it('rejects nonboolean manual read states', async () => {
    await request(app.getHttpServer())
      .patch('/progress/chapters/1')
      .send({ read: 'false' })
      .expect(400);
  });
});
