import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';

import { type LinkedinEnrichmentRunAs } from 'src/logic-functions/types/linkedin-enrichment-run-as.type';
import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';
import { isTransientLinkedinError } from 'src/logic-functions/utils/is-transient-linkedin-error.util';

// Set one field per update, filtered on it being empty, to keep member edits and isolate validation errors
export const setEmptyPersonFieldOrWarn = async ({
  personId,
  runAs,
  field,
  emptyFieldFilter,
  data,
  deadlineAtMs,
}: {
  personId: string;
  runAs: LinkedinEnrichmentRunAs;
  field: string;
  emptyFieldFilter: Record<string, unknown>;
  data: Record<string, unknown>;
  deadlineAtMs: number;
}): Promise<'UPDATED' | 'UNCHANGED' | 'FAILED'> => {
  try {
    const { updatePeople } = await new CoreApiClient({
      runAs,
      fetch: createDeadlineBoundFetch({ deadlineAtMs }),
    }).mutation({
      updatePeople: {
        __args: {
          filter: { and: [{ id: { eq: personId } }, emptyFieldFilter] },
          data,
        },
        id: true,
      },
    });

    return isNonEmptyArray(updatePeople) ? 'UPDATED' : 'UNCHANGED';
  } catch (error) {
    // Rethrown so the job retries before the person is marked as enriched
    if (isTransientLinkedinError(error)) {
      throw error;
    }

    console.warn(
      `[linkedin] could not set the ${field} of person ${personId}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return 'FAILED';
  }
};
