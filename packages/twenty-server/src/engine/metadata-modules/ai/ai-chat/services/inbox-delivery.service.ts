import { Injectable, Logger } from '@nestjs/common';

import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { InboxParticipantWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-participant-writer.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { type InboxDeliveryResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-delivery-result.type';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';

@Injectable()
export class InboxDeliveryService {
  private readonly logger = new Logger(InboxDeliveryService.name);

  constructor(
    private readonly sharingService: InboxSharingService,
    private readonly inboxParticipantWriterService: InboxParticipantWriterService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
  ) {}

  async deliverMessageToInboxes({
    messageId,
    mentionedWorkspaceMemberIds,
    initialRecipientWorkspaceMemberIds,
    ...access
  }: InboxThreadAccessArgs & {
    messageId: string;
    mentionedWorkspaceMemberIds: string[];
    initialRecipientWorkspaceMemberIds: string[];
  }): Promise<InboxDeliveryResult> {
    let deliveredMentionWorkspaceMemberIds: string[] = [];
    let deliveredRecipientWorkspaceMemberIds: string[] = [];

    if (isNonEmptyArray(mentionedWorkspaceMemberIds)) {
      try {
        deliveredMentionWorkspaceMemberIds =
          await this.deliverThreadToMemberInboxes({
            ...access,
            workspaceMemberIds: mentionedWorkspaceMemberIds,
            reason: InboxDeliveryReason.MENTION,
          });
      } catch (error) {
        this.logger.warn(
          doNotTranslate(
            `Could not deliver mentions for chat message ${messageId} in thread ${access.threadId} of workspace ${access.workspaceId}: ${formatErrorWithCause(error)}`,
          ),
        );
      }
    }

    const deliveredMentionWorkspaceMemberIdSet = new Set(
      deliveredMentionWorkspaceMemberIds,
    );
    const remainingInitialRecipientWorkspaceMemberIds =
      initialRecipientWorkspaceMemberIds.filter(
        (workspaceMemberId) =>
          !deliveredMentionWorkspaceMemberIdSet.has(workspaceMemberId),
      );

    if (isNonEmptyArray(remainingInitialRecipientWorkspaceMemberIds)) {
      try {
        deliveredRecipientWorkspaceMemberIds =
          await this.deliverThreadToMemberInboxes({
            ...access,
            workspaceMemberIds: remainingInitialRecipientWorkspaceMemberIds,
            reason: InboxDeliveryReason.RECIPIENT,
          });
      } catch (error) {
        this.logger.warn(
          doNotTranslate(
            `Could not deliver initial recipients for chat message ${messageId} in thread ${access.threadId} of workspace ${access.workspaceId}: ${formatErrorWithCause(error)}`,
          ),
        );
      }
    }

    const deliveredWorkspaceMemberIdSet = new Set([
      ...deliveredMentionWorkspaceMemberIds,
      ...deliveredRecipientWorkspaceMemberIds,
    ]);

    return {
      deliveredMentionWorkspaceMemberIds,
      deliveredRecipientWorkspaceMemberIds: [
        ...new Set(initialRecipientWorkspaceMemberIds),
      ].filter((workspaceMemberId) =>
        deliveredWorkspaceMemberIdSet.has(workspaceMemberId),
      ),
    };
  }

  async deliverThreadToMemberInboxes({
    workspaceMemberIds,
    reason,
    ...access
  }: InboxThreadAccessArgs & {
    workspaceMemberIds: string[];
    reason: InboxDeliveryReason;
  }): Promise<string[]> {
    await this.sharingService.assertHasMentionResolutionOrThrow(
      access.workspaceId,
    );

    const thread = await this.sharingService.getThreadWithAccess({
      ...access,
      operationType: 'update',
    });
    const candidateWorkspaceMemberIds = [...new Set(workspaceMemberIds)].filter(
      (workspaceMemberId) => workspaceMemberId !== access.workspaceMemberId,
    );

    if (!isNonEmptyArray(candidateWorkspaceMemberIds)) {
      return [];
    }

    const deliveredWorkspaceMemberIds =
      await this.sharingService.findEligibleParticipantWorkspaceMemberIds({
        ...access,
        memberIds: candidateWorkspaceMemberIds,
      });

    if (!isNonEmptyArray(deliveredWorkspaceMemberIds)) {
      return deliveredWorkspaceMemberIds;
    }

    await this.inboxParticipantWriterService.writeParticipantInboxState({
      ...access,
      workspaceMemberIds: deliveredWorkspaceMemberIds,
      reason,
    });

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId: access.workspaceId,
      threadBefore: thread,
    });

    return deliveredWorkspaceMemberIds;
  }
}
