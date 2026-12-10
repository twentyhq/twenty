import { type CalendarEventParticipantWorkspaceEntity } from 'src/modules/calendar/common/standard-objects/calendar-event-participant.workspace-entity';
import { type CallParticipantWorkspaceEntity } from 'src/modules/call/standard-objects/call-participant.workspace-entity';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

type ParticipantWithSourceRecordId =
  | Pick<MessageParticipantWorkspaceEntity, 'messageId'>
  | Pick<CalendarEventParticipantWorkspaceEntity, 'calendarEventId'>
  | Pick<CallParticipantWorkspaceEntity, 'callId'>;

export const getParticipantSourceRecordId = (
  participant: ParticipantWithSourceRecordId,
): string => {
  if ('messageId' in participant) {
    return participant.messageId;
  }

  if ('callId' in participant) {
    return participant.callId;
  }

  return participant.calendarEventId;
};
