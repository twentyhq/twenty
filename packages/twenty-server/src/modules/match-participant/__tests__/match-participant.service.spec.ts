import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { FieldMetadataType } from 'twenty-shared/types';
import { type Repository } from 'typeorm';

import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { isStandardObjectInWorkspaceContext } from 'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { ParticipantTargetReconciliationService } from 'src/modules/match-participant/participant-target-reconciliation.service';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

jest.mock(
  'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util',
);
jest.mock(
  'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util',
);

const TRANSACTION_SCOPE: WorkspaceTransactionScope = {
  workspaceId: 'workspace-id',
  getRepository: jest.fn(),
  getRepositoryWithoutPermissionChecks: jest.fn(),
  executeRawQuery: jest.fn(),
  afterCommit: jest.fn(),
};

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
    it('never reads a custom object holding the call participant name', async () => {
      jest.mocked(isStandardObjectInWorkspaceContext).mockReturnValue(false);

      const testingModule = await Test.createTestingModule({
        providers: [
          MatchParticipantService,
          {
            provide: WorkspaceOrmManager,
            useValue: {
              executeTransactionInWorkspaceContext: (
                work: (
                  transactionScope: WorkspaceTransactionScope,
                ) => Promise<void>,
              ) => work(TRANSACTION_SCOPE),
            },
          },
          { provide: ParticipantTargetReconciliationService, useValue: {} },
          { provide: getRepositoryToken(MessageChannelEntity), useValue: {} },
        ],
      }).compile();

      await testingModule
        .get(MatchParticipantService)
        .matchParticipantsForPersonHandles({
          objectMetadataName: 'callParticipant',
          personHandleField: { name: 'phones', type: FieldMetadataType.PHONES },
          handles: ['+123'],
          changedPersonIds: ['person-id'],
          workspaceId: 'workspace-id',
        });

      expect(isStandardObjectInWorkspaceContext).toHaveBeenCalledWith(
        'callParticipant',
      );
      expect(
        getWorkspaceRepositoryWithOptionalTransaction,
      ).not.toHaveBeenCalled();
    });
  });
});
