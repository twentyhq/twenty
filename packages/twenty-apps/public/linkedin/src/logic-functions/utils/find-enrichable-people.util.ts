import { CoreApiClient } from 'twenty-client-sdk/core';

import { type EnrichablePersonRecord } from 'src/logic-functions/types/enrichable-person-record.type';
import { type LinkedinEnrichmentRunAs } from 'src/logic-functions/types/linkedin-enrichment-run-as.type';
import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';

export const findEnrichablePeople = async ({
  personIds,
  runAs,
  deadlineAtMs,
}: {
  personIds: string[];
  runAs: LinkedinEnrichmentRunAs;
  deadlineAtMs: number;
}): Promise<EnrichablePersonRecord[]> => {
  const { people } = await new CoreApiClient({
    runAs,
    fetch: createDeadlineBoundFetch({ deadlineAtMs }),
  }).query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          jobTitle: true,
          emails: { primaryEmail: true },
          phones: { primaryPhoneNumber: true },
          linkedinLink: { primaryLinkUrl: true },
        },
      },
    },
  });

  return (
    people?.edges?.map((edge: { node: EnrichablePersonRecord }) => edge.node) ??
    []
  );
};
