import { randomUUID } from 'node:crypto';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  listConnections,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import {
  buildAlloPerson,
  type PushablePersonRecord,
} from 'src/logic-functions/utils/build-allo-person.util';
import { enqueueAlloPushPeopleJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

export const alloPushPeopleHandler = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<PushablePersonRecord>
        | ObjectRecordUpdateEvent<PushablePersonRecord>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ scheduledPersonCount: number }> => {
  const personIds = batch.events
    .map((event) => event.properties.after)
    .filter((person) => isDefined(buildAlloPerson(person)))
    .map(({ id }) => id);

  if (!isNonEmptyArray(personIds)) {
    return { scheduledPersonCount: 0 };
  }

  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  }).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `[allo] Could not list the Allo connections: ${toErrorMessage(error)}`,
    );
  });

  for (const { id } of connections) {
    await enqueueAlloPushPeopleJobsOrThrow({
      chainId: randomUUID(),
      connectedAccountId: id,
      personIds,
      attempt: 1,
    });
  }

  return { scheduledPersonCount: personIds.length };
};
