import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinProfileLinks } from 'src/logic-functions/types/linkedin-profile-links.type';
import { normalizeLinkedinProfileLinks } from 'src/logic-functions/utils/normalize-linkedin-profile-links.util';

type PersonWithLinkedinLink = {
  id: string;
  linkedinLink?: LinkedinProfileLinks | null;
};

// Twenty matches message participants on the canonical link, and messages are stored under www.linkedin.com/in/<identifier>
export const normalizePersonLinkedinLinks = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<PersonWithLinkedinLink>
        | ObjectRecordUpdateEvent<PersonWithLinkedinLink>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ normalizedPersonCount: number }> => {
  const updates = batch.events.flatMap(({ properties: { after } }) => {
    const linkedinLink = normalizeLinkedinProfileLinks(after?.linkedinLink);

    return isDefined(after) && isDefined(linkedinLink)
      ? [{ personId: after.id, linkedinLink }]
      : [];
  });

  const client = new CoreApiClient({ runAs: 'application' });

  for (const { personId, linkedinLink } of updates) {
    await client.mutation({
      updatePerson: {
        __args: { id: personId, data: { linkedinLink } },
        id: true,
      },
    });
  }

  return { normalizedPersonCount: updates.length };
};
