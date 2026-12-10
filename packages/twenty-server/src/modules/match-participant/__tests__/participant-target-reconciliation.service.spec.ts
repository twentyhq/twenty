import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { withWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { ParticipantTargetReconciliationService } from 'src/modules/match-participant/participant-target-reconciliation.service';

jest.mock(
  'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util',
);

describe('ParticipantTargetReconciliationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(getWorkspaceRepositoryWithOptionalTransaction).mockReturnValue({
      find: jest.fn().mockResolvedValue([]),
    } as never);
  });

  it('reconciles people on standard participant objects only, skipping a custom object holding the call participant name', async () => {
    const flatObjectMetadataMaps = buildFlatObjectMetadataMapsByName({
      standardObjectNames: ['messageParticipant', 'calendarEventParticipant'],
      customObjectNames: ['callParticipant'],
    });
    const service = new ParticipantTargetReconciliationService({
      executeInWorkspaceContext: (work: () => Promise<void>) =>
        withWorkspaceContext({ flatObjectMetadataMaps } as never, work),
      runInWorkspaceTransaction: (
        work: (transactionScope: unknown) => Promise<void>,
      ) => work({}),
    } as unknown as WorkspaceOrmManager);

    await service.reconcileTargetsForPeople({
      personIds: ['person-id'],
      workspaceId: 'workspace-id',
    });

    const readObjectNames = jest
      .mocked(getWorkspaceRepositoryWithOptionalTransaction)
      .mock.calls.map(([{ objectMetadataName }]) => objectMetadataName);

    expect(readObjectNames).toEqual([
      'messageParticipant',
      'calendarEventParticipant',
    ]);
  });

  it('never reads a custom object holding the call target name', async () => {
    const flatObjectMetadataMaps = buildFlatObjectMetadataMapsByName({
      standardObjectNames: ['callParticipant'],
      customObjectNames: ['callTarget'],
    });
    const service = new ParticipantTargetReconciliationService(
      {} as WorkspaceOrmManager,
    );

    await withWorkspaceContext({ flatObjectMetadataMaps } as never, () =>
      service.reconcileParticipantTargets({
        objectMetadataName: 'callParticipant',
        sourceRecordIds: ['call-id'],
      }),
    );

    const readObjectNames = jest
      .mocked(getWorkspaceRepositoryWithOptionalTransaction)
      .mock.calls.map(([{ objectMetadataName }]) => objectMetadataName);

    expect(readObjectNames).toEqual(['callParticipant']);
  });
});
