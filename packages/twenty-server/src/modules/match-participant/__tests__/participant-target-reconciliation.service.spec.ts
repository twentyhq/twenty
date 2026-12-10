import { Test } from '@nestjs/testing';

import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { isStandardObjectInWorkspaceContext } from 'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { ParticipantTargetReconciliationService } from 'src/modules/match-participant/participant-target-reconciliation.service';

jest.mock(
  'src/engine/twenty-orm/utils/is-standard-object-in-workspace-context.util',
);

describe('ParticipantTargetReconciliationService', () => {
  const findParticipants = jest.fn();
  const getRepositoryWithoutPermissionChecks = jest.fn();
  const transactionScope: WorkspaceTransactionScope = {
    workspaceId: 'workspace-id',
    getRepository: jest.fn(),
    getRepositoryWithoutPermissionChecks,
    executeRawQuery: jest.fn(),
    afterCommit: jest.fn(),
  };

  const buildService = async () => {
    const testingModule = await Test.createTestingModule({
      providers: [
        ParticipantTargetReconciliationService,
        {
          provide: WorkspaceOrmManager,
          useValue: {
            executeInWorkspaceContext: (work: () => Promise<void>) => work(),
            runInWorkspaceTransaction: (
              work: (scope: WorkspaceTransactionScope) => Promise<void>,
            ) => work(transactionScope),
          },
        },
      ],
    }).compile();

    return testingModule.get(ParticipantTargetReconciliationService);
  };

  const listReadObjectNames = () =>
    getRepositoryWithoutPermissionChecks.mock.calls.map(
      ([objectMetadataName]) => objectMetadataName,
    );

  beforeEach(() => {
    jest.clearAllMocks();

    findParticipants.mockResolvedValue([]);
    getRepositoryWithoutPermissionChecks.mockReturnValue({
      find: findParticipants,
    });
  });

  it('reconciles people on standard participant objects only, skipping a custom object holding the call participant name', async () => {
    jest
      .mocked(isStandardObjectInWorkspaceContext)
      .mockImplementation((nameSingular) => nameSingular !== 'callParticipant');

    const service = await buildService();

    await service.reconcileTargetsForPeople({
      personIds: ['person-id'],
      workspaceId: 'workspace-id',
    });

    expect(listReadObjectNames()).toEqual([
      'messageParticipant',
      'calendarEventParticipant',
    ]);
  });

  it('never reads a custom object holding the call target name', async () => {
    jest
      .mocked(isStandardObjectInWorkspaceContext)
      .mockImplementation((nameSingular) => nameSingular !== 'callTarget');

    const service = await buildService();

    await service.reconcileParticipantTargets({
      objectMetadataName: 'callParticipant',
      sourceRecordIds: ['call-id'],
      transactionScope,
    });

    expect(listReadObjectNames()).toEqual(['callParticipant']);
  });
});
