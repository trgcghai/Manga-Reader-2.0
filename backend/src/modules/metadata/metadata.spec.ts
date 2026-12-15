import { parseCandidates, validateMapping } from './metadata-parser';
import { publicAddress, sourceUrl } from './source-fetch';
import { MetadataService } from './metadata.service';
import * as network from './source-fetch';
import type { Repository } from 'typeorm';
import type { MetadataSource } from './metadata-source.entity';
import { MetadataApprovalService } from './metadata-approval.service';
import type { DataSource } from 'typeorm';

describe('external metadata', () => {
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
  const mapping = {
    items: 'results',
    title: 'name',
    authors: 'authors',
    status: 'status',
  };
  it('returns every titled JSON candidate, including a single item, as a list', () => {
    const items = [
      { name: 'A', authors: ['X', 'X'], status: 'complete' },
      { name: 'B' },
    ];
    const parse = (results: unknown[]) =>
      parseCandidates({ type: 'json', mapping }, JSON.stringify({ results }));
    expect(parse(items)).toEqual([
      { title: 'A', authors: ['X'] },
      { title: 'B' },
    ]);
    expect(parse(items.slice(1))).toEqual([{ title: 'B' }]);
    expect(parse([])).toEqual([]);
    expect(() => parse([{ unknown: true }])).toThrow('mapping');
  });
  it('extracts text within each HTML result', () => {
    expect(
      parseCandidates(
        {
          type: 'html',
          mapping: { items: 'article', title: 'h2', genres: '.genre' },
        },
        '<article><h2>A &amp; B</h2><i class="genre">Comedy</i></article>',
      ),
    ).toEqual([{ title: 'A & B', genres: ['Comedy'] }]);
    expect(() => validateMapping('html', { title: 'h1' })).toThrow();
  });
  it('encodes searches and limits destinations to public HTTPS', () => {
    expect(
      sourceUrl('https://example.org/q?t={title}', 'A&B').searchParams.get('t'),
    ).toBe('A&B');
    expect(() => sourceUrl('https://{title}/x', 'example.org')).toThrow();
    expect(() => sourceUrl('http://example.org', '')).toThrow();
    for (const address of [
      '127.0.0.1',
      '10.0.0.1',
      '::1',
      '::ffff:127.0.0.1',
      '169.254.169.254',
    ])
      expect(publicAddress(address)).toBe(false);
    expect(publicAddress('8.8.8.8')).toBe(true);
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
  it('rejects stale approval before writing', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue({ updatedAt: new Date(1000) }),
      save: jest.fn(),
    };
    const db = {
      transaction: (fn: (manager: unknown) => unknown) =>
        fn({ getRepository: () => repo }),
    };
    const service = new MetadataApprovalService(db as unknown as DataSource);
    await expect(
      service.apply(1, {
        expectedUpdatedAt: new Date(0).toISOString(),
        description: 'new',
      }),
    ).rejects.toThrow('changed');
    expect(repo.save).not.toHaveBeenCalled();
  });
});
