import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CONNECTED_ACCOUNT_DELETED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-deleted.constant';
import { CONNECTED_ACCOUNT_HANDLE_ALIASES_UPDATED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-handle-aliases-updated.constant';
import { type ConnectedAccountDeletedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-deleted.type';
import { type ConnectedAccountHandleAliasesUpdatedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-handle-aliases-updated.type';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { type CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';
import {
  CalendarEventParticipantMatchParticipantJob,
  type CalendarEventParticipantMatchParticipantJobData,
} from 'src/modules/calendar/calendar-event-participant-manager/jobs/calendar-event-participant-match-participant.job';
import { WorkspaceMemberHandleService } from 'src/modules/match-participant/workspace-member-handle.service';
import {
  MessageParticipantMatchParticipantJob,
  type MessageParticipantMatchParticipantJobData,
} from 'src/modules/messaging/message-participant-manager/jobs/message-participant-match-participant.job';

@Injectable()
export class ParticipantConnectedAccountListener {
  constructor(
    @InjectMessageQueue(MessageQueue.messagingQueue)
    private readonly messagingQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.calendarQueue)
    private readonly calendarQueueService: MessageQueueService,
    private readonly workspaceMemberHandleService: WorkspaceMemberHandleService,
  ) {}

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_HANDLE_ALIASES_UPDATED_EVENT)
  async handleHandleAliasesUpdatedEvent(
    payload: CustomWorkspaceEventBatch<ConnectedAccountHandleAliasesUpdatedEvent>,
  ) {
    await this.matchParticipantsForConnectedAccountOwners(payload);
  }

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_DELETED_EVENT)
  async handleDeletedEvent(
    payload: CustomWorkspaceEventBatch<ConnectedAccountDeletedEvent>,
  ) {
    await this.matchParticipantsForConnectedAccountOwners(payload);
  }

  private async matchParticipantsForConnectedAccountOwners({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<
    Pick<ConnectedAccountDeletedEvent, 'userWorkspaceId'>
  >) {
    if (!isDefined(workspaceId)) {
      return;
    }

    const workspaceMemberIds =
      await this.workspaceMemberHandleService.findWorkspaceMemberIdsByUserWorkspaceIds(
        {
          workspaceId,
          userWorkspaceIds: events.map(
            ({ userWorkspaceId }) => userWorkspaceId,
          ),
        },
      );

    if (!isNonEmptyArray(workspaceMemberIds)) {
      return;
    }

    const participantMatching = { personEmails: [], workspaceMemberIds };
    const jobOptions = { workspaceId, isWorkspaceJob: true } as const;

    await this.messagingQueueService.add<MessageParticipantMatchParticipantJobData>(
      MessageParticipantMatchParticipantJob.name,
      { workspaceId, participantMatching },
      jobOptions,
    );

    await this.calendarQueueService.add<CalendarEventParticipantMatchParticipantJobData>(
      CalendarEventParticipantMatchParticipantJob.name,
      { workspaceId, participantMatching },
      jobOptions,
    );
  }
}
