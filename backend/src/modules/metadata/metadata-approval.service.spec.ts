import { FileService } from '../file/file.service';
import { fetchCover } from './utils/source-fetch';
jest.mock('./utils/source-fetch');
import type { DataSource } from 'typeorm';
import { MetadataApprovalService } from './metadata-approval.service';

describe('MetadataApprovalService', () => {
  it('clears explicitly approved lists when the last badge is removed', async () => {
    const updatedAt = new Date(0);
    const repo = {
      findOne: jest.fn().mockResolvedValue({ updatedAt }),
      save: jest.fn(),
    };
    const db = {
      transaction: (fn: (manager: unknown) => unknown) =>
        fn({ getRepository: () => repo }),
    };
    const service = new MetadataApprovalService(
      db as unknown as DataSource,
      {} as FileService,
    );
    await service.apply(1, {
      expectedUpdatedAt: updatedAt.toISOString(),
      authors: [],
      genres: [],
      alternativeTitles: [],
    });
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        authors: [],
        genres: [],
        alternativeTitles: [],
      }),
    );
  });
  it('rejects stale approval before writing', async () => {
    const repo = {
      findOne: jest.fn().mockResolvedValue({ updatedAt: new Date(1000) }),
      save: jest.fn(),
    };
    const db = {
      transaction: (fn: (manager: unknown) => unknown) =>
        fn({ getRepository: () => repo }),
    };
    const service = new MetadataApprovalService(
      db as unknown as DataSource,
      {} as FileService,
    );
    await expect(
      service.apply(1, {
        expectedUpdatedAt: new Date(0).toISOString(),
        description: 'new',
      }),
    ).rejects.toThrow('changed');
    expect(repo.save).not.toHaveBeenCalled();
  });
  it.each([
    'saved',
    'download failure',
    'upload failure',
    'stale during download',
  ] as const)('handles cover import: %s', async (outcome) => {
    const updatedAt = new Date(0);
    const original = {
      id: 1,
      updatedAt,
      coverPath: 'https://storage.example/bucket/manga/cover/old.png',
    };
    const repo = {
      findOneBy: jest.fn().mockResolvedValue(original),
      findOne: jest.fn().mockResolvedValue({
        ...original,
        updatedAt:
          outcome === 'stale during download' ? new Date(1) : updatedAt,
      }),
      save: jest.fn(),
      existsBy: jest.fn().mockResolvedValue(false),
    };
    const manager = { getRepository: () => repo };
    const db = {
      ...manager,
      transaction: (fn: (value: typeof manager) => unknown) => fn(manager),
    };
    const stored = {
      key: 'manga/cover/new.png',
      url: 'https://storage.example/bucket/manga/cover/new.png',
    };
    const files = {
      upload: jest.fn().mockResolvedValue(stored),
      delete: jest.fn(),
      bucket: 'bucket',
      getPublicObjectUrl: FileService.prototype.getPublicObjectUrl,
      publicUrl: 'https://storage.example',
    };
    const image = { buffer: Buffer.from('fixture'), mimetype: 'image/png' };
    jest.mocked(fetchCover).mockReset().mockResolvedValue(image);
    if (outcome === 'download failure')
      jest.mocked(fetchCover).mockRejectedValue(Error('download failed'));
    if (outcome === 'upload failure')
      files.upload.mockRejectedValue(Error('upload failed'));
    const service = new MetadataApprovalService(
      db as unknown as DataSource,
      files as unknown as FileService,
    );
    const coverPath = 'https://images.example/cover.png';
    const result = service.apply(1, {
      coverPath,
      expectedUpdatedAt: updatedAt.toISOString(),
    });
    if (outcome === 'saved') {
      await result;
      expect(files.upload).toHaveBeenCalledWith(
        'manga/cover',
        image.buffer,
        image.mimetype,
      );
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({
          coverPath: '/' + stored.key,
          coverSourceUrl: coverPath,
        }),
      );
      expect(files.delete).toHaveBeenCalledWith('manga/cover/old.png');
    } else {
      await expect(result).rejects.toThrow();
      expect(repo.save).not.toHaveBeenCalled();
      if (outcome === 'stale during download')
        expect(files.delete).toHaveBeenCalledWith(stored.key);
      else expect(files.delete).not.toHaveBeenCalled();
    }
  });
});
