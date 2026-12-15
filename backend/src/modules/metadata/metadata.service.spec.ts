import { MetadataService } from './metadata.service';
import * as network from './utils/source-fetch';
import type { Repository } from 'typeorm';
import type { MetadataSource } from './entities/metadata-source.entity';

describe('MetadataService', () => {
  it('persists configuration and applies bulk status changes to all sources', async () => {
    const repo = {
      create: jest.fn((dto: unknown) => dto),
      save: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
      updateAll: jest.fn(),
      delete: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const service = new MetadataService(
      repo as unknown as Repository<MetadataSource>,
    );
    const config = {
      name: 'Catalog',
      url: 'https://example.org/search?q={title}',
      type: 'json' as const,
      mapping: { title: 'name' },
      enabled: true,
    };
    await service.save(config);
    expect(repo.save).toHaveBeenCalledWith(config);
    await service.save({ ...config, name: 'New catalog' }, 4);
    expect(repo.update).toHaveBeenCalledWith(4, {
      ...config,
      name: 'New catalog',
    });
    await service.setEnabled(false);
    await service.setEnabled(true);
    expect(repo.updateAll.mock.calls).toEqual([
      [{ enabled: false }],
      [{ enabled: true }],
    ]);
    await service.setEnabled(false, 4);
    expect(repo.update).toHaveBeenCalledWith(4, { enabled: false });
    await service.remove(4);
    expect(repo.delete).toHaveBeenCalledWith(4);
  });
  it.each([null, { enabled: false }])(
    'rejects unavailable sources before fetching',
    async (source) => {
      const fetch = jest.spyOn(network, 'fetchSource');
      try {
        const service = new MetadataService({
          findOneBy: jest.fn().mockResolvedValue(source),
        } as unknown as Repository<MetadataSource>);
        await expect(service.search(1, 'A')).rejects.toThrow();
        expect(fetch).not.toHaveBeenCalled();
      } finally {
        fetch.mockRestore();
      }
    },
  );
});
