import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { withWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { type MatchParticipantService } from 'src/modules/match-participant/match-participant.service';

jest.mock(
  'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util',
);

describe('CallParticipantMatchingService', () => {
  const matchParticipants = jest.fn();
  const unlinkedParticipants = [{ id: 'participant-id', callId: 'call-id' }];

  const matchCallParticipants = async (
    flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>,
  ) => {
    const service = new CallParticipantMatchingService(
      {
        executeTransactionInWorkspaceContext: (
          work: (transactionScope: unknown) => Promise<void>,
        ) =>
          withWorkspaceContext({ flatObjectMetadataMaps } as never, () =>
            work({}),
          ),
      } as unknown as WorkspaceOrmManager,
      {
        matchParticipants,
      } as unknown as MatchParticipantService<CallParticipantWorkspaceEntity>,
    );

    await service.matchCallParticipants({
      callIds: ['call-id'],
      workspaceId: 'workspace-id',
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();

    jest.mocked(getWorkspaceRepositoryWithOptionalTransaction).mockReturnValue({
      find: jest.fn().mockResolvedValue(unlinkedParticipants),
    } as never);
  });

  it('matches the unlinked participants of the standard call participant object', async () => {
    await matchCallParticipants(
      buildFlatObjectMetadataMapsByName({
        standardObjectNames: ['callParticipant'],
      }),
    );

    expect(matchParticipants).toHaveBeenCalledWith(
      expect.objectContaining({
        participants: unlinkedParticipants,
        objectMetadataName: 'callParticipant',
      }),
    );
  });

  it('never reads a custom object holding the call participant name', async () => {
    await matchCallParticipants(
      buildFlatObjectMetadataMapsByName({
        customObjectNames: ['callParticipant'],
      }),
    );

    expect(
      getWorkspaceRepositoryWithOptionalTransaction,
    ).not.toHaveBeenCalled();
    expect(matchParticipants).not.toHaveBeenCalled();
  });
});
