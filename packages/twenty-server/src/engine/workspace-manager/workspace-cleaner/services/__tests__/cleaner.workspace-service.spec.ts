import { Test, type TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { WorkspaceActivationStatus } from 'twenty-shared/workspace';

import { BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { EmailService } from 'src/engine/core-modules/email/email.service';
import { I18nService } from 'src/engine/core-modules/i18n/i18n.service';
import { KeyValuePairEntity } from 'src/engine/core-modules/key-value-pair/key-value-pair.entity';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UserService } from 'src/engine/core-modules/user/services/user.service';
import { UserVarsService } from 'src/engine/core-modules/user/user-vars/services/user-vars.service';
import { WorkspaceService } from 'src/engine/core-modules/workspace/services/workspace.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';
import { CleanerWorkspaceService } from 'src/engine/workspace-manager/workspace-cleaner/services/cleaner.workspace-service';

const MAX_NUMBER_OF_WORKSPACES_DELETED_PER_EXECUTION = 2;

const softDeletedWorkspaces = ['workspace-1', 'workspace-2', 'workspace-3'].map(
  (id) => ({
    id,
    displayName: id,
    activationStatus: WorkspaceActivationStatus.SUSPENDED,
    deletedAt: new Date('2020-01-01'),
  }),
);

describe('CleanerWorkspaceService', () => {
  let service: CleanerWorkspaceService;
  let loggerLogSpy: jest.SpyInstance;

  const workspaceDestroyQueueService = { add: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CleanerWorkspaceService,
        { provide: WorkspaceService, useValue: {} },
        {
          provide: TwentyConfigService,
          useValue: {
            get: jest.fn((key: string) =>
              key === 'MAX_NUMBER_OF_WORKSPACES_DELETED_PER_EXECUTION'
                ? MAX_NUMBER_OF_WORKSPACES_DELETED_PER_EXECUTION
                : 0,
            ),
          },
        },
        { provide: UserVarsService, useValue: {} },
        { provide: UserService, useValue: {} },
        { provide: EmailService, useValue: {} },
        {
          provide: getRepositoryToken(WorkspaceEntity),
          useValue: {
            find: jest.fn().mockResolvedValue(softDeletedWorkspaces),
          },
        },
        {
          provide: getRepositoryToken(KeyValuePairEntity),
          useValue: { find: jest.fn().mockResolvedValue([]) },
        },
        {
          provide: getWorkspaceScopedRepositoryToken(BillingSubscriptionEntity),
          useValue: {},
        },
        { provide: I18nService, useValue: {} },
        { provide: WorkspaceDomainsService, useValue: {} },
        {
          provide: getQueueToken(MessageQueue.workspaceDestroyQueue),
          useValue: workspaceDestroyQueueService,
        },
      ],
    }).compile();

    service = module.get(CleanerWorkspaceService);
    loggerLogSpy = jest
      .spyOn(service['logger'], 'log')
      .mockImplementation(() => undefined);
  });

  const getLoggedDestructions = () =>
    loggerLogSpy.mock.calls
      .map(([message]) => message)
      .filter((message) => message.includes('Enqueuing destruction'));

  it('should stop enqueuing destructions at the per-execution limit', async () => {
    workspaceDestroyQueueService.add.mockImplementation(
      async (_jobName: string, { workspaceId }: { workspaceId: string }) =>
        `destroy-soft-deleted-workspace-${workspaceId}`,
    );

    await service.batchWarnOrCleanSuspendedWorkspaces({
      workspaceIds: softDeletedWorkspaces.map(({ id }) => id),
      ignoreDestroyGracePeriod: true,
    });

    expect(workspaceDestroyQueueService.add).toHaveBeenCalledTimes(2);
    expect(getLoggedDestructions()).toHaveLength(2);
  });

  it('should list as many destructions in a dry run as a real run enqueues', async () => {
    await service.batchWarnOrCleanSuspendedWorkspaces({
      workspaceIds: softDeletedWorkspaces.map(({ id }) => id),
      dryRun: true,
      ignoreDestroyGracePeriod: true,
    });

    expect(workspaceDestroyQueueService.add).not.toHaveBeenCalled();
    expect(getLoggedDestructions()).toEqual([
      'DRY RUN - Enqueuing destruction of workspace workspace-1 workspace-1',
      'DRY RUN - Enqueuing destruction of workspace workspace-2 workspace-2',
    ]);
  });
});
