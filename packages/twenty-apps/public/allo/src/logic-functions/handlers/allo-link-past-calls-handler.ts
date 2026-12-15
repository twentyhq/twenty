import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';

import {
  AlloPastCallLinkingService,
  type AlloPastCallLinkingResult,
  type LinkablePerson,
} from 'src/logic-functions/services/allo-past-call-linking.service';

export const alloLinkPastCallsHandler = (
  batch: DatabaseEventBatchPayload<
    | ObjectRecordCreateEvent<LinkablePerson>
    | ObjectRecordUpdateEvent<LinkablePerson>
  >,
): Promise<AlloPastCallLinkingResult> =>
  new AlloPastCallLinkingService().linkPastCallsOrThrow(
    batch.events.map((event) => event.properties.after),
  );
