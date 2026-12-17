import { Injectable } from '@nestjs/common';

import { InboxThreadConversationType } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { InboxReplyDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-decision.enum';
import { InboxReplyExecutionDecision } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-reply-execution-decision.enum';
import { InboxAssistantPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-policy.service';
import { InboxReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-policy.service';
import { extractInboxMessageMentionedWorkspaceMemberIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/extract-inbox-message-mentioned-workspace-member-ids.util';
import { readInboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/utils/read-inbox-assistant-reply-context.util';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';

@Injectable()
export class InboxReplyExecutionPolicyService {
  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    private readonly assistantPolicyService: InboxAssistantPolicyService,
    private readonly replyPolicyService: InboxReplyPolicyService,
    private readonly featureFlagService: FeatureFlagService,
  ) {}

  async shouldExecute({
    threadId,
    workspaceId,
    userWorkspaceId,
    messageId,
  }: {
    threadId: string;
    workspaceId: string;
    userWorkspaceId: string;
    messageId?: string;
  }): Promise<boolean> {
    const [thread, message] = await Promise.all([
      this.threadRepository.findOneOrFail(workspaceId, {
        where: { id: threadId },
      }),
      isDefined(messageId)
        ? this.messageRepository.findOne(workspaceId, {
            where: { id: messageId, threadId, role: InboxMessageRole.USER },
            relations: ['parts'],
          })
        : Promise.resolve(null),
    ]);

    if (isDefined(messageId) && !isDefined(message)) {
      return false;
    }

    if (
      thread.conversationType !== InboxThreadConversationType.DIRECT_MESSAGE &&
      !(await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        workspaceId,
      ))
    ) {
      return true;
    }

    const context = readInboxAssistantReplyContext(message?.parts);
    const decision =
      await this.assistantPolicyService.resolveReplyExecutionDecision({
        workspaceId,
        thread,
        context,
      });

    if (decision !== InboxReplyExecutionDecision.REEVALUATE) {
      return decision === InboxReplyExecutionDecision.EXECUTE;
    }

    const text = (message?.parts ?? [])
      .filter((part) => part.type === 'text')
      .map((part) => part.textContent ?? '')
      .join('\n');

    return this.replyPolicyService.shouldReply({
      decision: InboxReplyDecision.EVALUATE,
      thread,
      senderWorkspaceMemberId: message?.senderWorkspaceMemberId ?? null,
      mentionedWorkspaceMemberIds:
        extractInboxMessageMentionedWorkspaceMemberIds(text),
      workspaceId,
      userWorkspaceId,
      text,
    });
  }
}
