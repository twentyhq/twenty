import { Test } from '@nestjs/testing';

import { MessageChannelSyncStatus } from 'twenty-shared/types';

import { ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';
import { MessageChannelSyncStatusService } from 'src/modules/messaging/common/services/message-channel-sync-status.service';
import { MESSAGING_THROTTLE_MAX_ATTEMPTS } from 'src/modules/messaging/message-import-manager/constants/messaging-throttle-max-attempts';
import {
  MessageImportDriverException,
  MessageImportDriverExceptionCode,
} from 'src/modules/messaging/message-import-manager/drivers/exceptions/message-import-driver.exception';
import {
  MessageImportExceptionHandlerService,
  MessageImportSyncStep,
} from 'src/modules/messaging/message-import-manager/services/messaging-import-exception-handler.service';
import { MessagingServerUnreachableWakeUpService } from 'src/modules/messaging/message-import-manager/services/messaging-server-unreachable-wake-up.service';
import { MessagingMonitoringService } from 'src/modules/messaging/monitoring/services/messaging-monitoring.service';

const WORKSPACE_ID = 'workspace-id';
const CHANNEL_ID = 'message-channel-id';

const unreachableError = new MessageImportDriverException(
  'IMAP network error: connect ECONNREFUSED 203.0.113.7:993',
  MessageImportDriverExceptionCode.SERVER_UNREACHABLE,
);

const buildChannel = (throttleFailureCount: number) => ({
  id: CHANNEL_ID,
  connectedAccountId: 'connected-account-id',
  throttleFailureCount,
});

describe('MessageImportExceptionHandlerService', () => {
  const messageChannelRepository = { increment: jest.fn(), update: jest.fn() };
  const syncStatusService = {
    markAsFailed: jest.fn(),
    markAsMessagesListFetchPending: jest.fn(),
    markAsMessagesImportPending: jest.fn(),
  };
  const exceptionHandlerService = { captureExceptions: jest.fn() };
  const serverUnreachableWakeUpService = {
    recordUnreachableAttempt: jest.fn(),
  };
  let service: MessageImportExceptionHandlerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        MessageImportExceptionHandlerService,
        {
          provide: getWorkspaceScopedRepositoryToken(MessageChannelEntity),
          useValue: messageChannelRepository,
        },
        {
          provide: MessageChannelSyncStatusService,
          useValue: syncStatusService,
        },
        { provide: ExceptionHandlerService, useValue: exceptionHandlerService },
        { provide: MessagingMonitoringService, useValue: { track: jest.fn() } },
        {
          provide: MessagingServerUnreachableWakeUpService,
          useValue: serverUnreachableWakeUpService,
        },
      ],
    }).compile();

    service = module.get(MessageImportExceptionHandlerService);
  });

  const handle = (
    exception: MessageImportDriverException,
    channel: ReturnType<typeof buildChannel>,
  ) =>
    service.handleDriverException(
      exception,
      MessageImportSyncStep.MESSAGE_LIST_FETCH,
      channel,
      WORKSPACE_ID,
    );

  it('records an unreachable server attempt and retries', async () => {
    await handle(unreachableError, buildChannel(0));

    expect(
      serverUnreachableWakeUpService.recordUnreachableAttempt,
    ).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      messageChannelId: CHANNEL_ID,
    });
    expect(
      syncStatusService.markAsMessagesListFetchPending,
    ).toHaveBeenCalledWith([CHANNEL_ID], WORKSPACE_ID, true);
    expect(syncStatusService.markAsFailed).not.toHaveBeenCalled();
  });

  it('leaves an unreachable server to the relaunch cron without reporting once retries are exhausted', async () => {
    await handle(
      unreachableError,
      buildChannel(MESSAGING_THROTTLE_MAX_ATTEMPTS),
    );

    expect(syncStatusService.markAsFailed).toHaveBeenCalledWith({
      messageChannelIds: [CHANNEL_ID],
      workspaceId: WORKSPACE_ID,
      syncStatus: MessageChannelSyncStatus.FAILED_UNKNOWN,
    });
    expect(exceptionHandlerService.captureExceptions).not.toHaveBeenCalled();
  });

  it('still reports other temporary errors once retries are exhausted', async () => {
    await handle(
      new MessageImportDriverException(
        'Gmail backend error',
        MessageImportDriverExceptionCode.TEMPORARY_ERROR,
      ),
      buildChannel(MESSAGING_THROTTLE_MAX_ATTEMPTS),
    );

    expect(
      serverUnreachableWakeUpService.recordUnreachableAttempt,
    ).not.toHaveBeenCalled();
    expect(exceptionHandlerService.captureExceptions).toHaveBeenCalled();
  });
});
