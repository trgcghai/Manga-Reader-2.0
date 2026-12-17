import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FileService } from './file.service';
import { PageImportService, type PageSet } from './page-import.service';

const archive = readFileSync(
  join(__dirname, '../../../test/fixtures/chapter.cbz'),
);

describe('page imports', () => {
  const storage = { putPage: jest.fn(), removeFolder: jest.fn() };
  const importer = new PageImportService(storage as unknown as FileService);
  const file = {
    originalname: 'chapter.CBZ',
    mimetype: 'application/octet-stream',
    buffer: archive,
  } as Express.Multer.File;
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('publishes only naturally ordered images with dimensions and media-relative paths', async () => {
    const result = await importer.import(7, 12, file, (set: PageSet) =>
      Promise.resolve(set),
    );
    expect(result.folderPath).toMatch(
      /^\/manga\/7\/chapter\/12\/translations\/[^/]+\/$/,
    );
    expect(result.pages).toEqual([
      { order: 1, width: 2, height: 3, path: result.folderPath + '001.png' },
      { order: 2, width: 10, height: 7, path: result.folderPath + '002.png' },
    ]);
    expect(storage.putPage).toHaveBeenCalledTimes(2);
    expect(storage.putPage).toHaveBeenCalledWith(
      result.pages[0].path.slice(1),
      expect.any(Buffer),
      'image/png',
    );
  });

  it('rejects a mismatched image extension before uploading any pages', async () => {
    const renamed = Buffer.from(
      archive.toString('latin1').split('10.png').join('10.gif'),
      'latin1',
    );
    const publish = jest.fn();
    await expect(
      importer.import(1, 1, { ...file, buffer: renamed }, publish),
    ).rejects.toThrow('Invalid image');
    expect(storage.putPage).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it.each(['upload', 'publish'])(
    'cleans the new folder on %s failure',
    async (step) => {
      if (step === 'upload')
        storage.putPage
          .mockResolvedValueOnce(undefined)
          .mockRejectedValueOnce(new Error('failed'));
      const publish = jest.fn().mockRejectedValue(new Error('failed'));
      await expect(importer.import(1, 1, file, publish)).rejects.toThrow(
        'failed',
      );
      expect(storage.removeFolder).toHaveBeenCalledWith(
        expect.stringMatching(/^manga\/1\/chapter\/1\/translations\/[^/]+\/$/),
      );
      expect(publish).toHaveBeenCalledTimes(step === 'upload' ? 0 : 1);
    },
  );
});
