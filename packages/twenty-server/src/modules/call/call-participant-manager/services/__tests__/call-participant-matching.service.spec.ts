import { Test } from '@nestjs/testing';

import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { isStandardObjectInWorkspaceContext } from 'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { CallParticipantMatchingService } from 'src/modules/call/call-participant-manager/services/call-participant-matching.service';
import { MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { PersonHandleFieldService } from 'src/modules/match-participant/person-handle-field/person-handle-field.service';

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

describe('CallParticipantMatchingService', () => {
  it('never reads a custom object holding the call participant name', async () => {
    jest.mocked(isStandardObjectInWorkspaceContext).mockReturnValue(false);

    const matchParticipants = jest.fn();
    const testingModule = await Test.createTestingModule({
      providers: [
        CallParticipantMatchingService,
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
        { provide: MatchParticipantService, useValue: { matchParticipants } },
        {
          provide: PersonHandleFieldService,
          useValue: {
            findByUniversalIdentifier: jest
              .fn()
              .mockResolvedValue({ name: 'phones', type: 'PHONES' }),
          },
        },
      ],
    }).compile();

    await testingModule
      .get(CallParticipantMatchingService)
      .matchCallParticipants({
        callIds: ['call-id'],
        workspaceId: 'workspace-id',
      });

    expect(isStandardObjectInWorkspaceContext).toHaveBeenCalledWith(
      'callParticipant',
    );
    expect(
      getWorkspaceRepositoryWithOptionalTransaction,
    ).not.toHaveBeenCalled();
    expect(matchParticipants).not.toHaveBeenCalled();
  });
});
