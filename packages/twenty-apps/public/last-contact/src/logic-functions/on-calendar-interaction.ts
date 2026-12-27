import {
  defineLogicFunction,
  type ObjectRecordUpdateEvent,
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
} from 'twenty-sdk/define';
import { type DatabaseEventBatchPayload } from 'twenty-sdk/logic-function';

import { BATCH_HANDLER_TIMEOUT_SECONDS } from 'src/constants/batch-handler-timeout-seconds';
import { CALENDAR_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type CalendarEventParticipantLink } from 'src/utils/apply-meeting-interactions';
import { enqueueInteractionJob } from 'src/utils/enqueue-interaction-job';

type CalendarEventParticipantUpdate = {
  personId?: string | null;
  calendarEventId?: string | null;
};

const handler = async (
  batch: DatabaseEventBatchPayload<
    ObjectRecordUpdateEvent<CalendarEventParticipantUpdate>
  >,
): Promise<void> => {
  console.log('on-calendar-interaction started', {
    eventCount: batch.events.length,
  });

  const linkByKey = new Map<string, CalendarEventParticipantLink>();

  for (const event of batch.events) {
    const personId = event.properties.after.personId;
    const calendarEventId = event.properties.after.calendarEventId;

    if (personId && calendarEventId) {
      linkByKey.set(`${personId}:${calendarEventId}`, {
        personId,
        calendarEventId,
      });
    }
  }

  await enqueueInteractionJob({
    kind: 'meeting',
    links: [...linkByKey.values()],
  });
};

const CALENDAR_EVENT_PARTICIPANT =
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.calendarEventParticipant;

export default defineLogicFunction({
  universalIdentifier: CALENDAR_INTERACTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'on-calendar-interaction',
  description:
    "Enqueues a paced update of a person's last-contacted fields, and of the last contact on their company and opportunities, when a calendar event participant is linked to them.",
  timeoutSeconds: BATCH_HANDLER_TIMEOUT_SECONDS,
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: CALENDAR_EVENT_PARTICIPANT.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [
      CALENDAR_EVENT_PARTICIPANT.fields.person.universalIdentifier,
    ],
    batchMode: true,
  },
  handler,
});
