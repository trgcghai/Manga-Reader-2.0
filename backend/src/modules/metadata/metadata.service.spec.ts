import { MetadataService } from './metadata.service';
import * as network from './utils/source-fetch';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MetadataSourceRepository } from './metadata-source.repository';
import { MetadataSource } from './entities/metadata-source.entity';

async function setup(repository: object) {
  const module = await Test.createTestingModule({
    providers: [
      MetadataService,
      MetadataSourceRepository,
      { provide: getRepositoryToken(MetadataSource), useValue: repository },
    ],
  }).compile();
  return module.get(MetadataService);
}

describe('MetadataService', () => {
  it('persists configuration and applies bulk status changes to all sources', async () => {
    const repo = {
      create: jest.fn((dto: unknown) => dto),
      save: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      updateAll: jest.fn(),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const service = await setup(repo);
    const config = {
      name: 'Catalog',
      url: 'https://example.org/search?q={title}',
      type: 'json' as const,
      mapping: { title: 'name' },
      enabled: true,
    };
    await service.create(config);
    expect(repo.save).toHaveBeenCalledWith(config);
    await service.update(4, { ...config, name: 'New catalog' });
    expect(repo.update).toHaveBeenCalledWith(4, {
      ...config,
      name: 'New catalog',
    });
    await service.setAllEnabled(false);
    await service.setAllEnabled(true);
    expect(repo.updateAll.mock.calls).toEqual([
      [{ enabled: false }],
      [{ enabled: true }],
    ]);
    await service.setEnabled(4, false);
    expect(repo.update).toHaveBeenCalledWith(4, { enabled: false });
    await service.remove(4);
    expect(repo.delete).toHaveBeenCalledWith(4);
  });
  it('reports a missing source when a single-source mutation matches no rows', async () => {
    const service = await setup({
      update: jest.fn().mockResolvedValue({ affected: 0 }),
      delete: jest.fn().mockResolvedValue({ affected: 0 }),
    });
    await expect(service.setEnabled(8, false)).rejects.toThrow(
      'Source no longer exists.',
    );
    await expect(service.remove(8)).rejects.toThrow('Source no longer exists.');
  });

  it.each([null, { enabled: false }])(
    'rejects unavailable sources before fetching',
    async (source) => {
      const fetch = jest.spyOn(network, 'fetchSource');
      try {
        const service = await setup({
          findOneBy: jest.fn().mockResolvedValue(source),
        });
        await expect(service.search(1, 'A')).rejects.toThrow();
        expect(fetch).not.toHaveBeenCalled();
      } finally {
        fetch.mockRestore();
      }
    },
  );
});
