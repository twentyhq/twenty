import { InboxThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-access.service';
import { Injectable } from '@nestjs/common';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { INBOX_THREAD_PARTICIPANT_COLUMN_NAMES } from 'src/engine/metadata-modules/ai/ai-chat/constants/inbox-thread-participant-column-names.constant';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadParticipantEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant-event.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { type InboxThreadParticipantRow } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-row.type';
import { type InboxThreadParticipantWrite } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-participant-write.type';
import { buildNextInboxLastMentionedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-inbox-last-mentioned-at.util';
import { buildNextInboxThreadParticipantUpdatedAt } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-next-inbox-thread-participant-updated-at.util';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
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

    const participantWrites =
      await this.workspaceOrmManager.executeTransactionInWorkspaceContext(
        (scope) =>
          this.upsertParticipantInboxState({
            scope,
            workspaceId,
            threadId,
            memberIds: participantWorkspaceMemberIds,
            reason,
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

  private async upsertParticipantInboxState({
    scope,
    workspaceId,
    threadId,
    memberIds: participantWorkspaceMemberIds,
    reason,
  }: Pick<InboxThreadAccessArgs, 'workspaceId' | 'threadId'> & {
    scope: WorkspaceTransactionScope;
    memberIds: string[];
    reason: InboxDeliveryReason;
  }): Promise<InboxThreadParticipantWrite[]> {
    const participantRepository =
      scope.getRepositoryWithoutPermissionChecks<InboxThreadParticipantRow>(
        'inboxThreadParticipant',
        { shouldSkipEventEmission: true },
      );
    const findParticipants = () =>
      participantRepository.find({
        select: INBOX_THREAD_PARTICIPANT_COLUMN_NAMES,
        where: {
          threadId,
          workspaceMemberId: In(participantWorkspaceMemberIds),
        },
        withDeleted: true,
      });

    let participantsBefore = await findParticipants();
    const existingParticipantWorkspaceMemberIds = new Set(
      participantsBefore.map(({ workspaceMemberId }) => workspaceMemberId),
    );
    const missingParticipantWorkspaceMemberIds =
      participantWorkspaceMemberIds.filter(
        (workspaceMemberId) =>
          !existingParticipantWorkspaceMemberIds.has(workspaceMemberId),
      );
    const insertedParticipantIds = new Set<string>();
    const shouldMarkAsMentioned = reason === InboxDeliveryReason.MENTION;

    if (isNonEmptyArray(missingParticipantWorkspaceMemberIds)) {
      const lastMentionedAt = shouldMarkAsMentioned
        ? new Date().toISOString()
        : null;
      const { identifiers } = await participantRepository.insert(
        missingParticipantWorkspaceMemberIds.map((workspaceMemberId) => ({
          threadId,
          workspaceMemberId,
          lastMentionedAt,
        })),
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

      participantsBefore = await findParticipants();
    }

    const participantBeforeByWorkspaceMemberId = new Map(
      participantsBefore
        .filter(({ id }) => !insertedParticipantIds.has(id))
        .map((participant) => [participant.workspaceMemberId, participant]),
    );

    for (const participantBefore of participantBeforeByWorkspaceMemberId.values()) {
      await participantRepository.update(
        { id: participantBefore.id },
        {
          lastReadAt: null,
          archivedAt: null,
          snoozedUntil: null,
          isSubscribed: true,
          ...(shouldMarkAsMentioned
            ? {
                lastMentionedAt:
                  buildNextInboxLastMentionedAt(participantBefore),
              }
            : {}),
          updatedAt: buildNextInboxThreadParticipantUpdatedAt(
            participantBefore.updatedAt,
          ),
        },
      );
    }

    const participantsAfter = await findParticipants();

    return participantsAfter.map((participantAfter) => ({
      before:
        participantBeforeByWorkspaceMemberId.get(
          participantAfter.workspaceMemberId,
        ) ?? null,
      after: participantAfter,
    }));
  }
}
