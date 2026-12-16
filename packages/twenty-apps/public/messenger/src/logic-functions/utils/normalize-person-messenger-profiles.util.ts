import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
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

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<PersonWithMessengerProfile[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          messengerProfile: {
            primaryLinkUrl: true,
            primaryLinkLabel: true,
            secondaryLinks: { url: true, label: true },
          },
        },
      },
    },
  });

  return (people?.edges ?? []).map(
    (edge: { node: PersonWithMessengerProfile }) => edge.node,
  );
};

// Secondary links can only be filtered as raw JSON, so the guard compares the primary link
const getUnchangedPrimaryLinkFilter = (
  primaryLinkUrl: string | null | undefined,
) =>
  isNonEmptyString(primaryLinkUrl)
    ? { messengerProfile: { primaryLinkUrl: { eq: primaryLinkUrl } } }
    : {
        or: [
          { messengerProfile: { primaryLinkUrl: { is: 'NULL' as const } } },
          { messengerProfile: { primaryLinkUrl: { eq: '' } } },
        ],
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
  const personIds = [
    ...new Set(
      batch.events.flatMap(({ properties: { after } }) =>
        isDefined(after) &&
        isDefined(normalizeMessengerProfileLinks(after.messengerProfile))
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

  // Events can arrive late, so the stored link is normalized rather than the event snapshot
  for (const person of await findPeople({ client, personIds })) {
    const messengerProfile = normalizeMessengerProfileLinks(
      person.messengerProfile,
    );

    if (!isDefined(messengerProfile)) {
      continue;
    }

    const { updatePeople } = await client.mutation({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: person.id } },
              getUnchangedPrimaryLinkFilter(
                person.messengerProfile?.primaryLinkUrl,
              ),
            ],
          },
          data: { messengerProfile },
        },
        id: true,
      },
    });

    normalizedPersonCount += (updatePeople ?? []).length;
  }

  return { normalizedPersonCount };
};
