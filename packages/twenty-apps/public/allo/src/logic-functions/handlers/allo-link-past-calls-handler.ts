import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  AlloPastCallLinkingService,
  type AlloPastCallLinkingResult,
  type LinkablePerson,
} from 'src/logic-functions/services/allo-past-call-linking.service';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const alloLinkPastCallsHandler = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<LinkablePerson>
        | ObjectRecordUpdateEvent<LinkablePerson>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<AlloPastCallLinkingResult> => {
  try {
    return await new AlloPastCallLinkingService().linkPastCallsOrThrow(
      batch.events.map((event) => event.properties.after),
    );
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not link past calls: ${toErrorMessage(error)}`,
    );
  }
};
