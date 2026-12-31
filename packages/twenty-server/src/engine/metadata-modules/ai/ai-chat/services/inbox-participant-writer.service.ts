import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { Injectable } from '@nestjs/common';

import chunk from 'lodash.chunk';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { INBOX_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-participant-column-names.constant';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant-event.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { type InboxThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-row.type';
import { buildNextInboxLastMentionedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-inbox-last-mentioned-at.util';
import { buildNextInboxThreadParticipantUpdatedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-inbox-thread-participant-updated-at.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { getWorkspaceAgentHistoryTable } from 'src/engine/metadata-modules/ai/ai-history/utils/get-workspace-agent-history-table.util';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';

@Injectable()
export class InboxParticipantWriterService {
  constructor(
    private readonly sharingService: InboxSharingService,
    private readonly participantEventService: InboxThreadParticipantEventService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly threadAccessService: InboxThreadAccessService,
  ) {}

  async writeParticipantInboxState({
    workspaceMemberIds,
    reason,
    ...access
  }: InboxThreadAccessArgs & {
    workspaceMemberIds: string[];
    reason: InboxDeliveryReason;
  }): Promise<void> {
    const participantWorkspaceMemberIds = [
      ...new Set(workspaceMemberIds),
    ].sort();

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

    await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
      async (scope) => {
        await this.addThreadMembers({
          scope,
          threadId,
          memberIds: participantWorkspaceMemberIds,
        });
        await this.upsertParticipantInboxState({
          scope,
          threads: [{ id: threadId }],
          memberIds: participantWorkspaceMemberIds,
          shouldMarkAsMentioned: reason === InboxDeliveryReason.MENTION,
        });
      },
      buildSystemAuthContext(workspaceId),
      { lite: true },
    );
  }

  async markAsAssigned({
    transactionScope,
    workspaceMemberId,
    threads,
    isSelfAssigned,
  }: {
    transactionScope: WorkspaceTransactionScope;
    workspaceMemberId: string;
    threads: Pick<InboxThreadWorkspaceEntity, 'id' | 'lastActivityAt'>[];
    isSelfAssigned: boolean;
  }): Promise<void> {
    await this.upsertParticipantInboxState({
      scope: transactionScope,
      threads,
      memberIds: [workspaceMemberId],
      isSelfAssigned,
    });
  }

  private async assertCanDeliverToWorkspaceMembers({
    memberIds: participantWorkspaceMemberIds,
    ...access
  }: InboxThreadAccessArgs & {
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
      throwInboxThreadNotFound();
    }
  }

  // Members are what the chat access rules read. A single update keeps
  // concurrent additions, and does not block a first open of the chat
  private async addThreadMembers({
    scope,
    threadId,
    memberIds,
  }: {
    scope: WorkspaceTransactionScope;
    threadId: string;
    memberIds: string[];
  }): Promise<void> {
    const { workspaceId } = scope;
    const threadTable =
      getWorkspaceAgentHistoryTable(workspaceId)('inboxThread');
    const updatedThreads = await scope.executeRawQuery(
      `WITH updated AS (
         UPDATE ${threadTable} thread
         SET "writerWorkspaceMemberIds" = COALESCE(thread."writerWorkspaceMemberIds", '{}') || ARRAY(
           SELECT member.id FROM unnest($2::text[]) AS member(id)
           WHERE member.id IS DISTINCT FROM thread."workspaceMemberId"::text
             AND NOT member.id = ANY(COALESCE(thread."writerWorkspaceMemberIds", '{}'))
         )
         WHERE thread.id = $1 AND EXISTS (
           SELECT 1 FROM unnest($2::text[]) AS member(id)
           WHERE member.id IS DISTINCT FROM thread."workspaceMemberId"::text
             AND NOT member.id = ANY(COALESCE(thread."writerWorkspaceMemberIds", '{}'))
         )
         RETURNING thread.id
       )
       SELECT id FROM updated`,
      [threadId, memberIds],
    );

    if (!isNonEmptyArray(updatedThreads)) {
      return;
    }

    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds: [threadId],
      participantIds: [],
      transactionScope: scope,
    });
  }

  private async upsertParticipantInboxState({
    scope,
    threads,
    memberIds,
    isSelfAssigned = false,
    shouldMarkAsMentioned = false,
  }: {
    scope: WorkspaceTransactionScope;
    threads: { id: string; lastActivityAt?: string | null }[];
    memberIds: string[];
    isSelfAssigned?: boolean;
    shouldMarkAsMentioned?: boolean;
  }): Promise<void> {
    const { workspaceId } = scope;
    const participantRepository =
      scope.getRepositoryWithoutPermissionChecks<InboxThreadParticipantRow>(
        'inboxThreadParticipant',
        { shouldSkipEventEmission: true },
      );
    const lastMentionedAt = shouldMarkAsMentioned
      ? new Date().toISOString()
      : null;
    const { identifiers } = await participantRepository.insert(
      threads.flatMap(({ id, lastActivityAt }) =>
        memberIds.map((workspaceMemberId) => ({
          threadId: id,
          workspaceMemberId,
          lastReadAt: isSelfAssigned ? lastActivityAt : null,
          lastMentionedAt,
          isSubscribed: true,
        })),
      ),
      { onConflictDoNothing: true },
    );
    const insertedIds = new Set(identifiers.map(({ id }) => id));
    const participantQuery = participantRepository
      .createQueryBuilder()
      .select(INBOX_THREAD_PARTICIPANT_COLUMN_NAMES)
      .where({
        threadId: In(threads.map(({ id }) => id)),
        workspaceMemberId: In(memberIds),
      })
      .withDeleted()
      .orderBy('threadId', 'ASC')
      .addOrderBy('workspaceMemberId', 'ASC');

    let participants = await participantQuery
      .clone()
      .forUpdate()
      .getMany<InboxThreadParticipantRow>();
    const existingParticipants = participants.filter(
      ({ id }) => !insertedIds.has(id),
    );

    for (const batch of chunk(existingParticipants, QUERY_MAX_RECORDS)) {
      await participantRepository.updateMany(
        batch.map((participant) => ({
          criteria: participant.id,
          partialEntity: {
            ...(isSelfAssigned ? {} : { lastReadAt: null }),
            archivedAt: null,
            snoozedUntil: null,
            isSubscribed: true,
            ...(shouldMarkAsMentioned
              ? { lastMentionedAt: buildNextInboxLastMentionedAt(participant) }
              : {}),
            updatedAt: buildNextInboxThreadParticipantUpdatedAt(
              participant.updatedAt,
            ),
          },
        })),
      );
    }

    if (isNonEmptyArray(existingParticipants)) {
      participants =
        await participantQuery.getMany<InboxThreadParticipantRow>();
    }

    await this.threadAccessService.recomputeThreadsAccess({
      workspaceId,
      threadIds: participants
        .filter(({ id }) => insertedIds.has(id))
        .map(({ threadId }) => threadId),
      participantIds: [...insertedIds],
      transactionScope: scope,
    });

    const beforeById = new Map(
      existingParticipants.map((participant) => [participant.id, participant]),
    );

    scope.afterCommit(async () => {
      for (const after of participants) {
        await this.participantEventService.emitParticipantWritten({
          workspaceId,
          before: beforeById.get(after.id) ?? null,
          after,
        });
      }
    });
  }
}
