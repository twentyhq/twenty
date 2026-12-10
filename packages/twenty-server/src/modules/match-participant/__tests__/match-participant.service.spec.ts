import { FieldMetadataType } from 'twenty-shared/types';
import { type Repository } from 'typeorm';

import { buildFlatObjectMetadataMapsByName } from 'src/engine/metadata-modules/flat-object-metadata/__mocks__/build-flat-object-metadata-maps-by-name.mock';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { withWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { type ParticipantTargetReconciliationService } from 'src/modules/match-participant/participant-target-reconciliation.service';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

jest.mock(
  'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util',
);

const buildId = (index: number) =>
  `00000000-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;

describe('MatchParticipantService', () => {
  const updateMany = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    const personQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orWhere: jest.fn().mockReturnThis(),
      withDeleted: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    jest.mocked(getWorkspaceRepositoryWithOptionalTransaction).mockReturnValue({
      createQueryBuilder: () => personQueryBuilder,
      find: jest.fn().mockResolvedValue([]),
      updateMany,
    } as never);
  });

  it('updates participants in ascending id order across chunks so overlapping matchings lock rows in one order', async () => {
    const service =
      new MatchParticipantService<MessageParticipantWorkspaceEntity>(
        {} as WorkspaceOrmManager,
        {
          reconcileParticipantTargets: jest.fn(),
        } as unknown as ParticipantTargetReconciliationService,
        {} as Repository<MessageChannelEntity>,
      );

    const participants = Array.from({ length: 300 }, (_, index) => ({
      id: buildId(index % 2 === 0 ? index : 1000 - index),
      handle: `person-${index}@example.com`,
      personId: 'previous-person-id',
      workspaceMemberId: null,
      messageId: 'message-id',
    })) as unknown as MessageParticipantWorkspaceEntity[];

    await service.matchParticipants({
      participants,
      sourceRecordIds: ['message-id'],
      objectMetadataName: 'messageParticipant',
      matchWith: 'personOnly',
    });

    const updatedIds = updateMany.mock.calls.flatMap(([inputs]) =>
      inputs.map(({ criteria }: { criteria: string }) => criteria),
    );

    expect(updateMany).toHaveBeenCalledTimes(2);
    expect(updatedIds).toEqual(
      participants
        .map(({ id }) => id)
        .sort((first, second) => (first < second ? -1 : 1)),
    );
  });

  describe('matchParticipantsForPersonHandles', () => {
    const matchCallParticipantsForPersonHandles = async (
      flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>,
    ) => {
      const service =
        new MatchParticipantService<CallParticipantWorkspaceEntity>(
          {
            executeTransactionInWorkspaceContext: (
              work: (transactionScope: unknown) => Promise<void>,
            ) =>
              withWorkspaceContext({ flatObjectMetadataMaps } as never, () =>
                work({}),
              ),
          } as unknown as WorkspaceOrmManager,
          {} as ParticipantTargetReconciliationService,
          {} as Repository<MessageChannelEntity>,
        );

      await service.matchParticipantsForPersonHandles({
        objectMetadataName: 'callParticipant',
        personHandleField: { name: 'phones', type: FieldMetadataType.PHONES },
        handles: ['+123'],
        changedPersonIds: ['person-id'],
        workspaceId: 'workspace-id',
      });
    };

    it('reads the participants of the standard call participant object', async () => {
      await matchCallParticipantsForPersonHandles(
        buildFlatObjectMetadataMapsByName({
          standardObjectNames: ['callParticipant'],
        }),
      );

      expect(
        getWorkspaceRepositoryWithOptionalTransaction,
      ).toHaveBeenCalledWith(
        expect.objectContaining({ objectMetadataName: 'callParticipant' }),
      );
    });

    it('never reads a custom object holding the call participant name', async () => {
      await matchCallParticipantsForPersonHandles(
        buildFlatObjectMetadataMapsByName({
          customObjectNames: ['callParticipant'],
        }),
      );

      expect(
        getWorkspaceRepositoryWithOptionalTransaction,
      ).not.toHaveBeenCalled();
    });
  });
});
