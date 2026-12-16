import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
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

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<PersonWithLinkedinLink[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          linkedinLink: {
            primaryLinkUrl: true,
            primaryLinkLabel: true,
            secondaryLinks: { url: true, label: true },
          },
        },
      },
    },
  });

  return (people?.edges ?? []).map(
    (edge: { node: PersonWithLinkedinLink }) => edge.node,
  );
};

// Secondary links can only be filtered as raw JSON, so the guard compares the primary link
const getUnchangedPrimaryLinkFilter = (
  primaryLinkUrl: string | null | undefined,
) =>
  isNonEmptyString(primaryLinkUrl)
    ? { linkedinLink: { primaryLinkUrl: { eq: primaryLinkUrl } } }
    : {
        or: [
          { linkedinLink: { primaryLinkUrl: { is: 'NULL' as const } } },
          { linkedinLink: { primaryLinkUrl: { eq: '' } } },
        ],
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
  const personIds = [
    ...new Set(
      batch.events.flatMap(({ properties: { after } }) =>
        isDefined(after) &&
        isDefined(normalizeLinkedinProfileLinks(after.linkedinLink))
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
    const linkedinLink = normalizeLinkedinProfileLinks(person.linkedinLink);

    if (!isDefined(linkedinLink)) {
      continue;
    }

    const { updatePeople } = await client.mutation({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: person.id } },
              getUnchangedPrimaryLinkFilter(
                person.linkedinLink?.primaryLinkUrl,
              ),
            ],
          },
          data: { linkedinLink },
        },
        id: true,
      },
    });

    normalizedPersonCount += (updatePeople ?? []).length;
  }

  return { normalizedPersonCount };
};
