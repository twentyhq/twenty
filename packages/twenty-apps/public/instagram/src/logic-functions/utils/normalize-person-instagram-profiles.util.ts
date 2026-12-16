import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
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

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<PersonWithInstagramProfile[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          instagramProfile: {
            primaryLinkUrl: true,
            primaryLinkLabel: true,
            secondaryLinks: { url: true, label: true },
          },
        },
      },
    },
  });

  return (people?.edges ?? []).map(
    (edge: { node: PersonWithInstagramProfile }) => edge.node,
  );
};

// Secondary links can only be filtered as raw JSON, so the guard compares the primary link
const getUnchangedPrimaryLinkFilter = (
  primaryLinkUrl: string | null | undefined,
) =>
  isNonEmptyString(primaryLinkUrl)
    ? { instagramProfile: { primaryLinkUrl: { eq: primaryLinkUrl } } }
    : {
        or: [
          { instagramProfile: { primaryLinkUrl: { is: 'NULL' as const } } },
          { instagramProfile: { primaryLinkUrl: { eq: '' } } },
        ],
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
  const personIds = [
    ...new Set(
      batch.events.flatMap(({ properties: { after } }) =>
        isDefined(after) &&
        isDefined(normalizeInstagramProfileLinks(after.instagramProfile))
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
    const instagramProfile = normalizeInstagramProfileLinks(
      person.instagramProfile,
    );

    if (!isDefined(instagramProfile)) {
      continue;
    }

    const { updatePeople } = await client.mutation({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: person.id } },
              getUnchangedPrimaryLinkFilter(
                person.instagramProfile?.primaryLinkUrl,
              ),
            ],
          },
          data: { instagramProfile },
        },
        id: true,
      },
    });

    normalizedPersonCount += (updatePeople ?? []).length;
  }

  return { normalizedPersonCount };
};
