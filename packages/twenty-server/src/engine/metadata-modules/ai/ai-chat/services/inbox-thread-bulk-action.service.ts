import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { type ObjectRecordFilter } from 'src/engine/api/graphql/workspace-query-builder/interfaces/object-record.interface';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { INBOX_THREAD_BULK_ACTION_JOB_RETRY_OPTIONS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-bulk-action-job-retry-options.constant';
import { type InboxThreadBulkActionResultDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread-bulk-action-result.dto';
import { CONTINUE_INBOX_THREAD_BULK_ACTION_JOB_NAME } from 'src/engine/metadata-modules/ai/ai-chat/jobs/continue-inbox-thread-bulk-action-job-name.constant';
import { InboxThreadFilterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-filter.service';
import { InboxThreadTriageService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-triage.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type ContinueInboxThreadBulkActionJobData } from 'src/engine/metadata-modules/ai/ai-chat/types/continue-inbox-thread-bulk-action-job-data.type';
import { type InboxThreadBulkAction } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-bulk-action.type';
import { hasInboxThreadBulkActionSnoozeEnded } from 'src/engine/metadata-modules/ai/ai-chat/utils/has-inbox-thread-bulk-action-snooze-ended.util';

@Injectable()
export class InboxThreadBulkActionService {
  constructor(
    private readonly threadFilterService: InboxThreadFilterService,
    private readonly threadService: InboxThreadService,
    private readonly triageService: InboxThreadTriageService,
    private readonly userAuthContextService: UserWorkspaceAuthContextService,
    @InjectMessageQueue(MessageQueue.workspaceQueue)
    private readonly workspaceQueueService: MessageQueueService,
  ) {}

  async runOrThrow({
    authContext,
    filter,
    action,
    after,
  }: {
    authContext: UserWorkspaceAuthContext;
    filter: Partial<ObjectRecordFilter>;
    action: InboxThreadBulkAction;
    after?: string;
  }): Promise<InboxThreadBulkActionResultDTO> {
    const { skippedCount, nextCursor } =
      await this.threadFilterService.processBatchesOrThrow({
        authContext,
        filter,
        after,
        processBatch: (threadIds) =>
          this.applyToBatch({ authContext, threadIds, action }),
      });

    if (!isDefined(nextCursor)) {
      return { skippedCount, isContinuingInBackground: false };
    }

    const workspaceId = authContext.workspace.id;

    await this.workspaceQueueService.add<ContinueInboxThreadBulkActionJobData>(
      CONTINUE_INBOX_THREAD_BULK_ACTION_JOB_NAME,
      {
        workspaceId,
        userWorkspaceId: authContext.userWorkspaceId,
        applicationId: authContext.application?.id ?? null,
        agentId: authContext.agentId,
        filter,
        action,
        after: nextCursor,
      },
      {
        ...INBOX_THREAD_BULK_ACTION_JOB_RETRY_OPTIONS,
        ...(isDefined(authContext.application)
          ? {
              workspaceId,
              applicationUniversalIdentifier:
                authContext.application.universalIdentifier,
            }
          : { workspaceId, isWorkspaceJob: true }),
      },
    );

    return { skippedCount, isContinuingInBackground: true };
  }

  async continueOrThrow({
    workspaceId,
    userWorkspaceId,
    applicationId,
    agentId,
    filter,
    action,
    after,
  }: ContinueInboxThreadBulkActionJobData): Promise<void> {
    // The triage service refuses an ended snooze, so every retry would fail
    if (hasInboxThreadBulkActionSnoozeEnded(action)) {
      return;
    }

    const authContext = await this.userAuthContextService.resolve({
      workspaceId,
      userWorkspaceId,
      applicationId,
    });

    await this.runOrThrow({
      authContext: isDefined(agentId)
        ? { ...authContext, agentId }
        : authContext,
      filter,
      action,
      after,
    });
  }

  private applyToBatch({
    authContext,
    threadIds,
    action,
  }: {
    authContext: UserWorkspaceAuthContext;
    threadIds: string[];
    action: InboxThreadBulkAction;
  }): Promise<number> {
    if (action.type === 'assign') {
      return this.threadService.assignBatch({
        authContext,
        threadIds,
        assigneeWorkspaceMemberId: action.assigneeWorkspaceMemberId,
      });
    }

    return this.triageService.updateInboxStateBatch({
      authContext,
      threadIds,
      action: action.action,
      target: action.target,
      snoozedUntil: isDefined(action.snoozedUntil)
        ? new Date(action.snoozedUntil)
        : null,
    });
  }
}
