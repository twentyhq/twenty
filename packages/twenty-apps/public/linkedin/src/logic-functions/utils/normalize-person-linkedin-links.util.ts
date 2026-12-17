import { isNonEmptyArray } from '@sniptt/guards';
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

type StoredPersonWithLinkedinLink = PersonWithLinkedinLink & {
  updatedAt: string;
};

const findPeople = async ({
  client,
  personIds,
}: {
  client: CoreApiClient;
  personIds: string[];
}): Promise<StoredPersonWithLinkedinLink[]> => {
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          updatedAt: true,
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
    (edge: { node: StoredPersonWithLinkedinLink }) => edge.node,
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
  person: StoredPersonWithLinkedinLink;
}): Promise<boolean> => {
  let storedPerson: StoredPersonWithLinkedinLink | undefined = person;

  for (let attempt = 1; isDefined(storedPerson); attempt++) {
    const linkedinLink = normalizeLinkedinProfileLinks(
      storedPerson.linkedinLink,
    );

    if (!isDefined(linkedinLink)) {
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
          data: { linkedinLink },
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

    // Only linkedinLink edits trigger this function, so a person edited by anything else is read again
    [storedPerson] = await findPeople({ client, personIds: [storedPerson.id] });
  }

  return false;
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
    if (await normalizeStoredPerson({ client, person })) {
      normalizedPersonCount += 1;
    }
  }

  return { normalizedPersonCount };
};
