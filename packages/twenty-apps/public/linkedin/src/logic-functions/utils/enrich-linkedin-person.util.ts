import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ENRICHMENT_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-enrichment-daily-profile-lookup-limit.constant';
import { type LinkedinPersonEnrichmentField } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { createDeadlineBoundFetch } from 'src/logic-functions/utils/create-deadline-bound-fetch.util';
import { buildLinkedinPersonEnrichment } from 'src/logic-functions/utils/build-linkedin-person-enrichment.util';
import { getLinkedinEnrichedPersonKey } from 'src/logic-functions/utils/get-linkedin-enriched-person-key.util';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { isTransientLinkedinError } from 'src/logic-functions/utils/is-transient-linkedin-error.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

// 'user' acts with the triggering member's permissions, falling back to the application without one
export type LinkedinEnrichmentRunAs = 'user' | 'application';

export type EnrichablePersonRecord = {
  id: string;
  jobTitle?: string | null;
  emails?: { primaryEmail?: string | null } | null;
  phones?: { primaryPhoneNumber?: string | null } | null;
  linkedinLink?: { primaryLinkUrl?: string | null } | null;
};

type EmptyValueCondition = { is: 'NULL' } | { eq: '' };

const buildEmptyFieldFilter = (
  toFieldFilter: (condition: EmptyValueCondition) => Record<string, unknown>,
) => ({ or: [toFieldFilter({ is: 'NULL' }), toFieldFilter({ eq: '' })] });

const EMPTY_JOB_TITLE_FILTER = buildEmptyFieldFilter((condition) => ({
  jobTitle: condition,
}));

const EMPTY_EMAIL_FILTER = buildEmptyFieldFilter((condition) => ({
  emails: { primaryEmail: condition },
}));

const EMPTY_PHONE_FILTER = buildEmptyFieldFilter((condition) => ({
  phones: { primaryPhoneNumber: condition },
}));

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

// Set one field per update, filtered on it being empty, to keep member edits and isolate validation errors
const setEmptyPersonFieldOrWarn = async ({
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

export const hasEmptyEnrichableField = (
  person: EnrichablePersonRecord,
): boolean =>
  !isNonEmptyString(person.jobTitle) ||
  !isNonEmptyString(person.emails?.primaryEmail) ||
  !isNonEmptyString(person.phones?.primaryPhoneNumber);

export const fillEmptyLinkedinPersonFields = async ({
  unipileAccountId,
  person,
  runAs,
  linkedinUserId,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  person: EnrichablePersonRecord;
  runAs: LinkedinEnrichmentRunAs;
  linkedinUserId: string;
  deadlineAtMs: number;
}): Promise<{
  updatedFields: LinkedinPersonEnrichmentField[];
  hasFailedWrite: boolean;
}> => {
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_ENRICHMENT_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const { jobTitle, email, phoneNumber } = buildLinkedinPersonEnrichment(
    await getUnipileUser({
      accountId: unipileAccountId,
      userId: linkedinUserId,
      deadlineAtMs,
      withSections: ['linkedin_experience_preview'],
    }),
  );

  const candidateUpdates = [
    {
      field: 'jobTitle' as const,
      label: 'job title',
      isEmpty: !isNonEmptyString(person.jobTitle),
      value: jobTitle,
      emptyFieldFilter: EMPTY_JOB_TITLE_FILTER,
      data: { jobTitle },
    },
    {
      field: 'email' as const,
      label: 'email',
      isEmpty: !isNonEmptyString(person.emails?.primaryEmail),
      value: email,
      emptyFieldFilter: EMPTY_EMAIL_FILTER,
      data: { emails: { primaryEmail: email } },
    },
    {
      field: 'phone' as const,
      label: 'phone',
      isEmpty: !isNonEmptyString(person.phones?.primaryPhoneNumber),
      value: phoneNumber,
      emptyFieldFilter: EMPTY_PHONE_FILTER,
      data: { phones: { primaryPhoneNumber: phoneNumber } },
    },
  ];
  const updatedFields: LinkedinPersonEnrichmentField[] = [];
  let hasFailedWrite = false;

  for (const candidateUpdate of candidateUpdates) {
    if (!isDefined(candidateUpdate.value) || !candidateUpdate.isEmpty) {
      continue;
    }

    const outcome = await setEmptyPersonFieldOrWarn({
      personId: person.id,
      runAs,
      field: candidateUpdate.label,
      emptyFieldFilter: candidateUpdate.emptyFieldFilter,
      data: candidateUpdate.data,
      deadlineAtMs,
    });

    if (outcome === 'UPDATED') {
      updatedFields.push(candidateUpdate.field);
    }

    hasFailedWrite = hasFailedWrite || outcome === 'FAILED';
  }

  return { updatedFields, hasFailedWrite };
};

export const enrichLinkedinPerson = async ({
  unipileAccountId,
  personId,
  providerUserId,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  personId: string;
  providerUserId: string;
  deadlineAtMs: number;
}): Promise<void> => {
  const enrichedPersonKey = getLinkedinEnrichedPersonKey(personId);

  if (await kv.get<boolean>(enrichedPersonKey)) {
    return;
  }

  const [person] = await findEnrichablePeople({
    personIds: [personId],
    runAs: 'application',
    deadlineAtMs,
  });

  if (!isDefined(person)) {
    return;
  }

  if (hasEmptyEnrichableField(person)) {
    await fillEmptyLinkedinPersonFields({
      unipileAccountId,
      person,
      runAs: 'application',
      linkedinUserId: providerUserId,
      deadlineAtMs,
    });

    console.log(`[linkedin] enriched person ${personId} from LinkedIn`);
  }

  await kv.set(enrichedPersonKey, true);
};
