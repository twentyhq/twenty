import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type MessengerProfileLinks } from 'src/logic-functions/types/messenger-profile-links.type';
import { normalizeMessengerProfileLinks } from 'src/logic-functions/utils/normalize-messenger-profile-links.util';

type PersonWithMessengerProfile = {
  id: string;
  messengerProfile?: MessengerProfileLinks | null;
};

// Twenty matches message participants on the exact link, and messages are stored under facebook.com/<username>
export const normalizePersonMessengerProfiles = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<PersonWithMessengerProfile>
        | ObjectRecordUpdateEvent<PersonWithMessengerProfile>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ normalizedPersonCount: number }> => {
  const updates = batch.events.flatMap(({ properties: { after } }) => {
    const messengerProfile = normalizeMessengerProfileLinks(
      after?.messengerProfile,
    );

    return isDefined(after) && isDefined(messengerProfile)
      ? [{ personId: after.id, messengerProfile }]
      : [];
  });

  const client = new CoreApiClient({ runAs: 'application' });

  for (const { personId, messengerProfile } of updates) {
    await client.mutation({
      updatePerson: {
        __args: { id: personId, data: { messengerProfile } },
        id: true,
      },
    });
  }

  return { normalizedPersonCount: updates.length };
};
