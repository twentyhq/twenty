import { randomUUID } from 'node:crypto';

import { isNonEmptyArray } from '@sniptt/guards';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  buildAlloPerson,
  type PushablePersonRecord,
} from 'src/logic-functions/utils/build-allo-person.util';
import { enqueueAlloPushPeopleJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import { listOneAlloConnectionPerTeamOrThrow } from 'src/logic-functions/utils/list-one-allo-connection-per-team-or-throw.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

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
  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    return { scheduledPersonCount: 0 };
  }

  const personIds = batch.events
    .map((event) => event.properties.after)
    .filter((person) => isDefined(buildAlloPerson(person)))
    .map(({ id }) => id);

  if (!isNonEmptyArray(personIds)) {
    return { scheduledPersonCount: 0 };
  }

  const connections = await listOneAlloConnectionPerTeamOrThrow();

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
