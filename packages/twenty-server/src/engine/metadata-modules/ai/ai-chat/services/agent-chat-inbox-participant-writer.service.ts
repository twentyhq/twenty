import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { type FindOptionsWhere, In } from 'typeorm';

import { AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/agent-chat-thread-participant-column-names.constant';
import { AgentChatInboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-delivery-reason.enum';
import { AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { AgentChatThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-participant-event.service';
import { type AgentChatThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-access-args.type';
import { type AgentChatThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-row.type';
import { type AgentChatThreadParticipantWrite } from 'src/engine/metadata-modules/ai/ai-chat/types/agent-chat-thread-participant-write.type';
import { type BuildAgentChatThreadParticipantValues } from 'src/engine/metadata-modules/ai/ai-chat/types/build-agent-chat-thread-participant-values.type';
import { buildInboxParticipantDeliveryValues } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-participant-delivery-values.util';
import { buildNextAgentChatThreadParticipantUpdatedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-agent-chat-thread-participant-updated-at.util';
import { throwAgentChatThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-agent-chat-thread-not-found.util';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

@Injectable()
export class AgentChatInboxParticipantWriterService {
  constructor(
    private readonly sharingService: AgentChatSharingService,
    private readonly participantEventService: AgentChatThreadParticipantEventService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly threadAccessService: AgentChatThreadAccessService,
  ) {}

  async writeParticipantInboxState({
    workspaceMemberIds,
    reason,
    ...access
  }: AgentChatThreadAccessArgs & {
    workspaceMemberIds: string[];
    reason: AgentChatInboxDeliveryReason;
  }): Promise<void> {
    const participantWorkspaceMemberIds = [...new Set(workspaceMemberIds)];

    if (!isNonEmptyArray(participantWorkspaceMemberIds)) {
      return;
    }

    await this.assertCanDeliverToWorkspaceMembers({
      ...access,
      memberIds: participantWorkspaceMemberIds.filter(
        (workspaceMemberId) => workspaceMemberId !== access.workspaceMemberId,
      ),
    });

    const { workspaceId, threadId } = access;

    await this.sharingService.getParticipantObjectMetadataId(workspaceId);

    const isMentioned = reason === AgentChatInboxDeliveryReason.MENTION;

    const participantWrites =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        (scope) =>
          this.upsertParticipantInboxState({
            scope,
            workspaceId,
            threadId,
            workspaceMemberIds: participantWorkspaceMemberIds,
            buildValues: (participant) =>
              buildInboxParticipantDeliveryValues({ participant, isMentioned }),
          }),
        buildSystemAuthContext(workspaceId),
        { lite: true },
      );

    for (const participantWrite of participantWrites) {
      await this.participantEventService.emitParticipantWritten({
        workspaceId,
        ...participantWrite,
      });
    }
  }

  async upsertParticipantInboxState({
    scope,
    workspaceId,
    threadId,
    workspaceMemberIds,
    buildValues,
    updateCondition = {},
  }: Pick<AgentChatThreadAccessArgs, 'workspaceId' | 'threadId'> & {
    scope: WorkspaceTransactionScope;
    workspaceMemberIds: string[];
    buildValues: BuildAgentChatThreadParticipantValues;
    updateCondition?: FindOptionsWhere<AgentChatThreadParticipantRow>;
  }): Promise<AgentChatThreadParticipantWrite[]> {
    const participantRepository =
      scope.getRepositoryWithoutPermissionChecks<AgentChatThreadParticipantRow>(
        'inboxThreadParticipant',
        { shouldSkipEventEmission: true },
      );
    const findParticipants = (
      where: FindOptionsWhere<AgentChatThreadParticipantRow>,
    ) =>
      participantRepository.find({
        select: AGENT_CHAT_THREAD_PARTICIPANT_COLUMN_NAMES,
        where: { ...where, threadId },
        withDeleted: true,
      });
    const findThreadParticipants = () =>
      findParticipants({ workspaceMemberId: In(workspaceMemberIds) });

    let participantsBefore = await findThreadParticipants();
    const existingParticipantWorkspaceMemberIds = new Set(
      participantsBefore.map(({ workspaceMemberId }) => workspaceMemberId),
    );
    const participantsToInsert = workspaceMemberIds
      .filter(
        (workspaceMemberId) =>
          !existingParticipantWorkspaceMemberIds.has(workspaceMemberId),
      )
      .flatMap((workspaceMemberId) => {
        const values = buildValues(null);

        return isDefined(values)
          ? [{ ...values, threadId, workspaceMemberId }]
          : [];
      });
    const insertedParticipantIds = new Set<string>();

    if (isNonEmptyArray(participantsToInsert)) {
      const { identifiers } = await participantRepository.insert(
        participantsToInsert,
        { onConflictDoNothing: true },
      );

      for (const { id } of identifiers) {
        insertedParticipantIds.add(id);
      }

      await this.threadAccessService.recomputeThreadsAccess({
        workspaceId,
        threadIds: [threadId],
        participantIds: identifiers.map(({ id }) => id),
        transactionScope: scope,
      });

      participantsBefore = await findThreadParticipants();
    }

    const participantBeforeByWorkspaceMemberId = new Map(
      participantsBefore
        .filter(({ id }) => !insertedParticipantIds.has(id))
        .map((participant) => [participant.workspaceMemberId, participant]),
    );
    const writtenParticipantIds = new Set(insertedParticipantIds);

    for (const participantBefore of participantBeforeByWorkspaceMemberId.values()) {
      const values = buildValues(participantBefore);

      if (!isDefined(values)) {
        continue;
      }

      const { generatedMaps: updatedParticipants } =
        await participantRepository.update(
          { ...updateCondition, id: participantBefore.id },
          {
            ...values,
            updatedAt: buildNextAgentChatThreadParticipantUpdatedAt(
              participantBefore.updatedAt,
            ),
          },
        );

      if (isNonEmptyArray(updatedParticipants)) {
        writtenParticipantIds.add(participantBefore.id);
      }
    }

    if (writtenParticipantIds.size === 0) {
      return [];
    }

    const participantsAfter = await findParticipants({
      id: In([...writtenParticipantIds]),
    });

    return participantsAfter.map((participantAfter) => ({
      before:
        participantBeforeByWorkspaceMemberId.get(
          participantAfter.workspaceMemberId,
        ) ?? null,
      after: participantAfter,
    }));
  }

  private async assertCanDeliverToWorkspaceMembers({
    memberIds: participantWorkspaceMemberIds,
    ...access
  }: AgentChatThreadAccessArgs & {
    memberIds: string[];
  }): Promise<void> {
    await this.sharingService.getThreadWithAccess({
      ...access,
      operationType: 'update',
    });

    const eligibleWorkspaceMemberIds =
      await this.sharingService.findEligibleParticipantWorkspaceMemberIds({
        ...access,
        memberIds: participantWorkspaceMemberIds,
      });

    if (
      eligibleWorkspaceMemberIds.length !== participantWorkspaceMemberIds.length
    ) {
      throwAgentChatThreadNotFound();
    }
  }
}
