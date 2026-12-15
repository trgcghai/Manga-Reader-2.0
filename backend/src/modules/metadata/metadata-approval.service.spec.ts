import type { DataSource } from 'typeorm';
import { MetadataApprovalService } from './metadata-approval.service';

describe('MetadataApprovalService', () => {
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
