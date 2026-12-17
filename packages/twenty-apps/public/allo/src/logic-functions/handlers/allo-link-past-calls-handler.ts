import { randomUUID } from 'node:crypto';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';

import { type LinkablePerson } from 'src/logic-functions/services/allo-past-call-linking.service';
import { enqueueAlloLinkPastCallsJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-link-past-calls-jobs-or-throw.util';
import { getPersonPhoneDigits } from 'src/logic-functions/utils/get-person-phone-digits.util';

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
): Promise<{ scheduledPersonCount: number }> => {
  const personIds = batch.events
    .map((event) => event.properties.after)
    .filter((person) => isNonEmptyArray(getPersonPhoneDigits(person)))
    .map(({ id }) => id);

  if (isNonEmptyArray(personIds)) {
    await enqueueAlloLinkPastCallsJobsOrThrow({
      chainId: randomUUID(),
      personIds,
      attempt: 1,
    });
  }

  return { scheduledPersonCount: personIds.length };
};
