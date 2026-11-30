import { CoreApiClient } from 'twenty-client-sdk/core';

import { type EnrichablePersonRecord } from 'src/logic-functions/types/enrichable-person-record.type';
import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';

export const findEnrichablePerson = async ({
  personId,
  deadlineAtMs,
}: {
  personId: string;
  deadlineAtMs: number;
}): Promise<EnrichablePersonRecord | undefined> => {
  const { people } = await new CoreApiClient({
    runAs: 'application',
    fetch: createDeadlineBoundFetch({ deadlineAtMs }),
  }).query({
    people: {
      __args: { filter: { id: { eq: personId } }, first: 1 },
      edges: {
        node: {
          id: true,
          jobTitle: true,
          emails: { primaryEmail: true },
          phones: { primaryPhoneNumber: true },
        },
      },
    },
  });

  return people?.edges?.map(
    (edge: { node: EnrichablePersonRecord }) => edge.node,
  )[0];
};
