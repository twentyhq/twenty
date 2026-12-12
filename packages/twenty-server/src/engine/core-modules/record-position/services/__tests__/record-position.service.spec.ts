import { RecordPositionService } from 'src/engine/core-modules/record-position/services/record-position.service';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

describe('RecordPositionService.overridePositionOnRecords', () => {
  const buildService = () => {
    const repository = {
      minimum: jest.fn().mockResolvedValue(10),
      maximum: jest.fn().mockResolvedValue(20),
    };

    const workspaceOrmManager = {
      executeInWorkspaceContext: (callback: () => Promise<unknown>) =>
        callback(),
      getRepositoryWithoutPermissionChecks: () => repository,
    } as unknown as WorkspaceOrmManager;

    return {
      service: new RecordPositionService(workspaceOrmManager),
      repository,
    };
  };

  it('returns records in input order with their positions resolved', async () => {
    const { service, repository } = buildService();

    const records = await service.overridePositionOnRecords({
      partialRecordInputs: [
        { id: 'numeric', position: 15 },
        { id: 'last', position: 'last' },
        { id: 'untouched', name: 'kept as is' },
        { id: 'first', position: 'first' },
      ],
      workspaceId: 'workspace-id',
      objectMetadata: {
        isCustom: false,
        nameSingular: 'company',
        fieldIdByName: { position: 'position-field-id' },
      },
      shouldBackfillPositionIfUndefined: false,
    });

    expect(records).toEqual([
      { id: 'numeric', position: 15 },
      { id: 'last', position: 21 },
      { id: 'untouched', name: 'kept as is' },
      { id: 'first', position: 9 },
    ]);
    expect(repository.minimum).toHaveBeenCalledTimes(1);
    expect(repository.minimum).toHaveBeenCalledWith('position');
    expect(repository.maximum).toHaveBeenCalledTimes(1);
    expect(repository.maximum).toHaveBeenCalledWith('position');
  });
});
