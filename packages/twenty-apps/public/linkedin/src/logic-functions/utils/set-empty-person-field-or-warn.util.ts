import { CoreApiClient } from 'twenty-client-sdk/core';

import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';
import { isTransientLinkedinError } from 'src/logic-functions/utils/is-transient-linkedin-error.util';

// Set one field per update, filtered on it being empty, to keep member edits and isolate validation errors
export const setEmptyPersonFieldOrWarn = async ({
  personId,
  field,
  emptyFieldFilter,
  data,
  deadlineAtMs,
}: {
  personId: string;
  field: string;
  emptyFieldFilter: Record<string, unknown>;
  data: Record<string, unknown>;
  deadlineAtMs: number;
}): Promise<void> => {
  try {
    await new CoreApiClient({
      runAs: 'application',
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
  } catch (error) {
    // Rethrown so the job retries before the person is marked as enriched
    if (isTransientLinkedinError(error)) {
      throw error;
    }

    console.warn(
      `[linkedin] could not set the ${field} of person ${personId}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
