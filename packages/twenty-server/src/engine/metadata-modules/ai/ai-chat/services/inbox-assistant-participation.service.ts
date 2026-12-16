import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { Not } from 'typeorm';

import { InboxAssistantPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-policy.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { type InboxAssistantParticipationArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation-args.type';
import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';

@Injectable()
export class InboxAssistantParticipationService {
  constructor(
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    private readonly assistantPolicyService: InboxAssistantPolicyService,
    private readonly sharingService: InboxSharingService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
  ) {}

  async resolveAssistantParticipation({
    workspaceId,
    workspaceMemberId,
    thread,
    isInitialMessage: providedIsInitialMessage,
    isUncommittedThread = false,
    transactionScope,
    isAssistantMentioned = false,
    isInitialAssistantParticipant,
    isReplyRequested = true,
    recipientWorkspaceMemberIds = [],
    mentionedWorkspaceMemberIds = [],
  }: InboxAssistantParticipationArgs & {
    workspaceId: string;
    workspaceMemberId: string;
    thread: InboxThreadWorkspaceEntity;
    isInitialMessage?: boolean;
    isReplyRequested?: boolean;
    isUncommittedThread?: boolean;
    transactionScope?: WorkspaceTransactionScope;
  }): Promise<InboxAssistantParticipation> {
    await this.sharingService.assertHasMentionResolutionOrThrow(workspaceId);

    const isInitialMessage =
      providedIsInitialMessage ??
      !(await this.messageRepository.existsBy(workspaceId, {
        threadId: thread.id,
        role: Not(InboxMessageRole.SYSTEM),
      }));
    const eligibleWorkspaceMemberIds =
      await this.sharingService.findEligibleParticipantWorkspaceMemberIds({
        workspaceId,
        workspaceMemberId,
        threadId: thread.id,
        transactionScope,
        memberIds: [
          ...mentionedWorkspaceMemberIds,
          ...(isInitialMessage ? recipientWorkspaceMemberIds : []),
        ],
      });
    const assistantMessageDecision =
      await this.assistantPolicyService.resolveAssistantMessageDecisionOrThrow({
        workspaceId,
        thread,
        candidateWorkspaceMemberIds: [
          workspaceMemberId,
          ...eligibleWorkspaceMemberIds,
        ],
        isAssistantMentioned,
        isInitialAssistantParticipant,
        isInitialMessage,
        isReplyRequested,
        isUncommittedThread,
        hasRequestedRecipients:
          isNonEmptyArray(recipientWorkspaceMemberIds) ||
          isNonEmptyArray(mentionedWorkspaceMemberIds),
      });

    return { ...assistantMessageDecision, isInitialMessage };
  }

  async persistAssistantParticipation({
    workspaceId,
    thread,
    participation,
    scope,
    shouldEmitEvent = true,
  }: {
    workspaceId: string;
    thread: InboxThreadWorkspaceEntity;
    participation: Pick<InboxAssistantParticipation, 'isAssistantParticipant'>;
    scope?: AgentHistoryTransactionScope;
    shouldEmitEvent?: boolean;
  }): Promise<void> {
    const { isAssistantParticipant } = participation;

    if (thread.isAssistantParticipant === isAssistantParticipant) {
      return;
    }

    const persistParticipationWithinTransaction = async (
      transactionScope: AgentHistoryTransactionScope,
    ) => {
      const updatedThreadCount = await transactionScope.update({
        name: 'inboxThread',
        where: {
          id: thread.id,
          isAssistantParticipant: !isAssistantParticipant,
        },
        values: { isAssistantParticipant },
      });

      if (updatedThreadCount > 0 && shouldEmitEvent) {
        transactionScope.afterCommit(() =>
          this.threadRecordEventService.emitThreadUpdated({
            workspaceId,
            threadBefore: thread,
          }),
        );
      }
    };

    if (isDefined(scope)) {
      await persistParticipationWithinTransaction(scope);

      return;
    }

    await this.conversationWriterService.runInTransaction({
      workspaceId,
      threadId: thread.id,
      work: persistParticipationWithinTransaction,
    });
  }
}
