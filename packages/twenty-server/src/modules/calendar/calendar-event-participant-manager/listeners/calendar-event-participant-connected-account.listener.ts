import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-handles-added.constant';
import { type ConnectedAccountHandlesAddedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-handles-added.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';
import {
  CalendarEventParticipantMatchParticipantJob,
  type CalendarEventParticipantMatchParticipantJobData,
} from 'src/modules/calendar/calendar-event-participant-manager/jobs/calendar-event-participant-match-participant.job';

@Injectable()
export class CalendarEventParticipantConnectedAccountListener {
  constructor(
    @InjectMessageQueue(MessageQueue.calendarQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_HANDLES_ADDED_EVENT)
  async handleHandlesAddedEvent({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<ConnectedAccountHandlesAddedEvent>) {
    if (!isDefined(workspaceId)) {
      return;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]);

    const workspaceMemberIds = events
      .map(
        ({ userWorkspaceId }) =>
          flatWorkspaceMemberMaps.idByUserWorkspaceId[userWorkspaceId],
      )
      .filter(isDefined);

    if (!isNonEmptyArray(workspaceMemberIds)) {
      return;
    }

    await this.messageQueueService.add<CalendarEventParticipantMatchParticipantJobData>(
      CalendarEventParticipantMatchParticipantJob.name,
      {
        workspaceId,
        participantMatching: { personEmails: [], workspaceMemberIds },
      },
      { workspaceId, isWorkspaceJob: true },
    );
  }
}
