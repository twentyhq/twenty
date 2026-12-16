import { createSubscriptionAuthorization } from 'src/engine/subscriptions/utils/create-subscription-authorization';
import { aiGraphqlApiExceptionHandler } from 'src/engine/metadata-modules/ai/utils/ai-graphql-api-exception-handler.util';
import { InboxConversationAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-conversation-access.service';
import { filterMapAsyncIterator } from 'src/engine/subscriptions/utils/filter-map-async-iterator';
import { withAsyncIteratorAuthorization } from 'src/engine/subscriptions/utils/with-async-iterator-authorization';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Subscription } from '@nestjs/graphql';

import { type AgentStreamEvent } from 'twenty-shared/ai';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type ApplicationCallerOperation } from 'src/engine/core-modules/application/types/application-caller-operation.type';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { LegacyInboxEventDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-event.dto';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { INBOX_KEEPALIVE_INTERVAL_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-keepalive-interval-ms.constant';
import { INBOX_STREAM_REAP_CHECK_INTERVAL_MS } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-stream-reap-check-interval-ms.constant';
import { InboxConversationInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-conversation.input';
import { InboxEventInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-event.input';
import { type InboxChannel } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-channel.type';
import { InboxEventDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-event.dto';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { SubscriptionService } from 'src/engine/subscriptions/subscription.service';
import { wrapAsyncIteratorWithLifecycle } from 'src/engine/subscriptions/utils/wrap-async-iterator-with-lifecycle';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

type InboxEventPayload = {
  onAgentChatEvent: {
    threadId: string | null;
    event: AgentStreamEvent;
  };
};

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
export class InboxSubscriptionResolver {
  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly conversationAccessService: InboxConversationAccessService,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
  ) {}

  @Subscription(() => InboxEventDTO, {
    resolve: ({ onAgentChatEvent }: InboxEventPayload) => onAgentChatEvent,
  })
  onInboxEvent(
    @Args() source: InboxConversationInput,
    @AuthWorkspace()
    workspace: Pick<FlatWorkspace, 'id' | 'workspaceCustomApplicationId'>,
    @AuthApplication({ allowUndefined: true })
    callerApplication: ApplicationCallerOperation['callingApplication'],
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ) {
    return this.subscribeToInboxEvents({
      source,
      workspace,
      callerApplication,
      workspaceMemberId,
    });
  }

  @Subscription(() => LegacyInboxEventDTO, {
    description:
      'Subscribe by runId for ai.generate(). For conversations use onInboxEvent.',
  })
  onAgentChatEvent(
    @Args() source: InboxEventInput,
    @AuthWorkspace()
    workspace: Pick<FlatWorkspace, 'id' | 'workspaceCustomApplicationId'>,
    @AuthApplication({ allowUndefined: true })
    callerApplication: ApplicationCallerOperation['callingApplication'],
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ) {
    return this.subscribeToInboxEvents({
      source,
      workspace,
      callerApplication,
      workspaceMemberId,
    });
  }

  private async subscribeToInboxEvents({
    source,
    workspace,
    callerApplication,
    workspaceMemberId,
  }: Parameters<
    InboxConversationAccessService['resolveReadableChannelOrThrow']
  >[0]) {
    let channel: InboxChannel = { kind: 'thread', channelId: '' };
    const authorize = createSubscriptionAuthorization({
      check: async () => {
        channel = await this.conversationAccessService
          .resolveReadableChannelOrThrow({
            workspace,
            callerApplication,
            workspaceMemberId,
            source,
          })
          .catch(aiGraphqlApiExceptionHandler);
      },
      maxAgeMs: INBOX_KEEPALIVE_INTERVAL_MS,
    });

    await authorize();

    const { kind, channelId } = channel;
    const threadId = kind === 'thread' ? channelId : null;
    const filterVisibleEvent = isDefined(threadId)
      ? this.conversationAccessService.createLiveEventFilter({
          workspaceId: workspace.id,
          threadId,
          workspaceMemberId,
          applicationId: callerApplication?.id,
        })
      : null;

    const iterator = filterMapAsyncIterator(
      await this.subscriptionService.subscribeToInbox<InboxEventPayload>({
        workspaceId: workspace.id,
        threadId: channelId,
      }),
      async ({ onAgentChatEvent: { event } }) => ({
        onAgentChatEvent: {
          threadId,
          event: isDefined(filterVisibleEvent)
            ? await filterVisibleEvent(event)
            : event,
        },
      }),
    );

    const keepalivePayload: InboxEventPayload = {
      onAgentChatEvent: { threadId, event: { type: 'keepalive' } },
    };

    let lastReapCheckAt = 0;

    return withAsyncIteratorAuthorization({
      iterator: wrapAsyncIteratorWithLifecycle(() => iterator, {
        initialValue: keepalivePayload,
        heartbeatErrorBehavior: 'close',
        onHeartbeat: async () => {
          await authorize(true);
          if (
            isDefined(threadId) &&
            Date.now() - lastReapCheckAt >= INBOX_STREAM_REAP_CHECK_INTERVAL_MS
          ) {
            lastReapCheckAt = Date.now();
            await this.reapWatchedStreamIfDead({
              workspaceId: workspace.id,
              threadId,
            });
          }

          await this.subscriptionService.publishToAgentChat({
            workspaceId: workspace.id,
            threadId: channelId,
            payload: keepalivePayload,
          });

          return true;
        },
        heartbeatIntervalMs: INBOX_KEEPALIVE_INTERVAL_MS,
      }),
      authorize,
    });
  }

  private async reapWatchedStreamIfDead({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<void> {
    const thread = await this.threadRepository
      .findOne(workspaceId, {
        where: { id: threadId },
        select: ['id', 'activeStreamId'],
      })
      .catch(() => null);

    if (!isDefined(thread)) {
      return;
    }

    await this.streamRecoveryService
      .reapDeadStream({ thread, workspaceId })
      .catch(() => {});
  }
}
