import { isNonEmptyArray } from '@sniptt/guards';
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

type StoredPersonWithInstagramProfile = PersonWithInstagramProfile & {
  updatedAt: string;
};

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<StoredPersonWithInstagramProfile[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          updatedAt: true,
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
    (edge: { node: StoredPersonWithInstagramProfile }) => edge.node,
  );
};

// The API returns updatedAt to the millisecond while the database keeps microseconds
const getUnchangedSinceReadFilter = (updatedAt: string) => {
  const readTime = Date.parse(updatedAt);

  return {
    updatedAt: {
      gt: new Date(readTime - 1).toISOString(),
      lt: new Date(readTime + 1).toISOString(),
    },
  };
};

const MAX_NORMALIZE_ATTEMPTS = 3;

const normalizeStoredPerson = async ({
  client,
  person,
}: {
  client: CoreApiClient;
  person: StoredPersonWithInstagramProfile;
}): Promise<boolean> => {
  let storedPerson: StoredPersonWithInstagramProfile | undefined = person;

  for (let attempt = 1; isDefined(storedPerson); attempt++) {
    const instagramProfile = normalizeInstagramProfileLinks(
      storedPerson.instagramProfile,
    );

    if (!isDefined(instagramProfile)) {
      return false;
    }

    const { updatePeople } = await client.mutation({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: storedPerson.id } },
              getUnchangedSinceReadFilter(storedPerson.updatedAt),
            ],
          },
          data: { instagramProfile },
        },
        id: true,
      },
    });

    if (isNonEmptyArray(updatePeople)) {
      return true;
    }

    if (attempt === MAX_NORMALIZE_ATTEMPTS) {
      return false;
    }

    // Only instagramProfile edits trigger this function, so a person edited by anything else is read again
    [storedPerson] = await findPeople({ client, personIds: [storedPerson.id] });
  }

  return false;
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
    if (await normalizeStoredPerson({ client, person })) {
      normalizedPersonCount += 1;
    }
  }

  return { normalizedPersonCount };
};
