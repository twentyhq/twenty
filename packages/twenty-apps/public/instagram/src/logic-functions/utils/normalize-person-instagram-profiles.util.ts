import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type InstagramProfileLinks } from 'src/logic-functions/types/instagram-profile-links.type';
import { normalizeInstagramProfileLinks } from 'src/logic-functions/utils/normalize-instagram-profile-links.util';

type PersonWithInstagramProfile = {
  id: string;
  instagramProfile?: InstagramProfileLinks | null;
};

// Twenty matches message participants on the exact link, and messages are stored under instagram.com/<username>
export const normalizePersonInstagramProfiles = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<PersonWithInstagramProfile>
        | ObjectRecordUpdateEvent<PersonWithInstagramProfile>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ normalizedPersonCount: number }> => {
  const updates = batch.events.flatMap(({ properties: { after } }) => {
    const instagramProfile = normalizeInstagramProfileLinks(
      after?.instagramProfile,
    );

    return isDefined(after) && isDefined(instagramProfile)
      ? [{ personId: after.id, instagramProfile }]
      : [];
  });

  const client = new CoreApiClient({ runAs: 'application' });

  for (const { personId, instagramProfile } of updates) {
    await client.mutation({
      updatePerson: {
        __args: { id: personId, data: { instagramProfile } },
        id: true,
      },
    });
  }

  return { normalizedPersonCount: updates.length };
};
