import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { toTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { type TelegramPersonRecord } from 'src/types/telegram-person-record.type';

const getNormalizedTelegramHandle = (
  telegramHandle: string | null | undefined,
): string | undefined => {
  const handle = toTelegramHandle(telegramHandle);

  return isDefined(handle) && handle !== telegramHandle ? handle : undefined;
};

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<TelegramPersonRecord[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: { node: { id: true, telegramHandle: true } },
    },
  });

  return (people?.edges ?? []).map(
    (edge: { node: TelegramPersonRecord }) => edge.node,
  );
};

// Twenty matches message participants on the exact handle, and messages are stored under the username without @
export const normalizePersonTelegramHandles = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<TelegramPersonRecord>
        | ObjectRecordUpdateEvent<TelegramPersonRecord>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ normalizedPersonCount: number }> => {
  const personIds = [
    ...new Set(
      batch.events.flatMap(({ properties: { after } }) =>
        isDefined(after) &&
        isDefined(getNormalizedTelegramHandle(after.telegramHandle))
          ? [after.id]
          : [],
      ),
    ),
  ];

  if (!isNonEmptyArray(personIds)) {
    return { normalizedPersonCount: 0 };
  }

  const client = new CoreApiClient({ runAs: 'application' });
  let normalizedPersonCount = 0;

  // Events can arrive late, so the stored handle is normalized rather than the event snapshot
  for (const person of await findPeople({ client, personIds })) {
    const telegramHandle = getNormalizedTelegramHandle(person.telegramHandle);

    if (!isDefined(telegramHandle)) {
      continue;
    }

    const { updatePeople } = await client.mutation({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: person.id } },
              { telegramHandle: { eq: person.telegramHandle } },
            ],
          },
          data: { telegramHandle },
        },
        id: true,
      },
    });

    normalizedPersonCount += (updatePeople ?? []).length;
  }

  return { normalizedPersonCount };
};
