import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';

import { CONNECTED_ACCOUNT_DELETED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-deleted.constant';
import { CONNECTED_ACCOUNT_HANDLE_ALIASES_UPDATED_EVENT } from 'src/engine/metadata-modules/connected-account/constants/connected-account-handle-aliases-updated.constant';
import { type ConnectedAccountDeletedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-deleted.type';
import { type ConnectedAccountHandleAliasesUpdatedEvent } from 'src/engine/metadata-modules/connected-account/types/connected-account-handle-aliases-updated.type';
import { OnCustomBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-custom-batch-event.decorator';
import { OnDatabaseBatchEvent } from 'src/engine/workspace-event-emitter/decorators/on-database-batch-event.decorator';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { objectRecordChangedProperties as objectRecordUpdateEventChangedProperties } from 'src/engine/core-modules/event-emitter/utils/object-record-changed-properties.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type CustomWorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/custom-workspace-batch-event.type';
import { WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { WorkspaceMemberHandleService } from 'src/modules/match-participant/workspace-member-handle.service';
import {
  CalendarEventParticipantMatchParticipantJob,
  type CalendarEventParticipantMatchParticipantJobData,
} from 'src/modules/calendar/calendar-event-participant-manager/jobs/calendar-event-participant-match-participant.job';
import { WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

@Injectable()
export class CalendarEventParticipantWorkspaceMemberListener {
  constructor(
    @InjectMessageQueue(MessageQueue.calendarQueue)
    private readonly messageQueueService: MessageQueueService,
    private readonly workspaceMemberHandleService: WorkspaceMemberHandleService,
  ) {}

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.CREATED)
  async handleCreatedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordCreateEvent<WorkspaceMemberWorkspaceEntity>
    >,
  ) {
    for (const eventPayload of payload.events) {
      if (!eventPayload.properties.after.userEmail) {
        continue;
      }

      await this.messageQueueService.add<CalendarEventParticipantMatchParticipantJobData>(
        CalendarEventParticipantMatchParticipantJob.name,
        {
          workspaceId: payload.workspaceId,
          participantMatching: {
            personEmails: [],
            workspaceMemberIds: [eventPayload.recordId],
          },
        },
        {
          workspaceId: payload.workspaceId,
          isWorkspaceJob: true,
        },
      );
    }
  }

  @OnDatabaseBatchEvent('workspaceMember', DatabaseEventAction.UPDATED)
  async handleUpdatedEvent(
    payload: WorkspaceEventBatch<
      ObjectRecordUpdateEvent<WorkspaceMemberWorkspaceEntity>
    >,
  ) {
    for (const eventPayload of payload.events) {
      if (
        objectRecordUpdateEventChangedProperties<WorkspaceMemberWorkspaceEntity>(
          eventPayload.properties.before,
          eventPayload.properties.after,
        ).includes('userEmail')
      ) {
        await this.messageQueueService.add<CalendarEventParticipantMatchParticipantJobData>(
          CalendarEventParticipantMatchParticipantJob.name,
          {
            workspaceId: payload.workspaceId,
            participantMatching: {
              personEmails: [],
              workspaceMemberIds: [eventPayload.recordId],
            },
          },
          {
            workspaceId: payload.workspaceId,
            isWorkspaceJob: true,
          },
        );
      }
    }
  }

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_HANDLE_ALIASES_UPDATED_EVENT)
  async handleConnectedAccountHandleAliasesUpdatedEvent(
    payload: CustomWorkspaceEventBatch<ConnectedAccountHandleAliasesUpdatedEvent>,
  ) {
    await this.matchParticipantsForConnectedAccountOwners(payload);
  }

  @OnCustomBatchEvent(CONNECTED_ACCOUNT_DELETED_EVENT)
  async handleConnectedAccountDeletedEvent(
    payload: CustomWorkspaceEventBatch<ConnectedAccountDeletedEvent>,
  ) {
    await this.matchParticipantsForConnectedAccountOwners(payload);
  }

  private async matchParticipantsForConnectedAccountOwners({
    workspaceId,
    events,
  }: CustomWorkspaceEventBatch<{ userWorkspaceId: string }>) {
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

    await this.messageQueueService.add<CalendarEventParticipantMatchParticipantJobData>(
      CalendarEventParticipantMatchParticipantJob.name,
      {
        workspaceId,
        participantMatching: {
          personEmails: [],
          workspaceMemberIds,
        },
      },
      {
        workspaceId,
        isWorkspaceJob: true,
      },
    );
  }
}
