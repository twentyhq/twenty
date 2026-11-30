import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ENRICH_PEOPLE_MAX_COUNT } from 'src/constants/linkedin-enrich-people-max-count.constant';
import {
  type LinkedinPeopleEnrichmentSummary,
  type LinkedinPersonEnrichmentResult,
} from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import {
  type EnrichablePersonRecord,
  fillEmptyLinkedinPersonFields,
  findEnrichablePeople,
  hasEmptyEnrichableField,
} from 'src/logic-functions/utils/enrich-linkedin-person.util';
import { findLinkedinEnrichmentAccountIds } from 'src/logic-functions/utils/find-linkedin-enrichment-account-ids.util';
import { getLinkedinEnrichedPersonKey } from 'src/logic-functions/utils/get-linkedin-enriched-person-key.util';
import { getLinkedinProfileSlug } from 'src/logic-functions/utils/get-linkedin-profile-slug.util';
import { LinkedinEnrichmentUnavailableError } from 'src/logic-functions/utils/linkedin-enrichment-unavailable-error.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

type LinkedinEnrichmentAccountCursor = {
  unipileAccountIds: string[];
  index: number;
};

const enrichPersonWithAvailableAccount = async ({
  person,
  linkedinUserId,
  accountCursor,
  deadlineAtMs,
}: {
  person: EnrichablePersonRecord;
  linkedinUserId: string;
  accountCursor: LinkedinEnrichmentAccountCursor;
  deadlineAtMs: number;
}): Promise<LinkedinPersonEnrichmentResult> => {
  while (accountCursor.index < accountCursor.unipileAccountIds.length) {
    try {
      const { updatedFields, hasFailedWrite } =
        await fillEmptyLinkedinPersonFields({
          unipileAccountId:
            accountCursor.unipileAccountIds[accountCursor.index],
          person,
          runAs: 'user',
          linkedinUserId,
          deadlineAtMs,
        });

      // A member without update rights must not stop the automatic enrichment, which runs as the application
      if (!hasFailedWrite) {
        await kv.set(getLinkedinEnrichedPersonKey(person.id), true);
      }

      return {
        personId: person.id,
        status:
          updatedFields.length > 0
            ? 'ENRICHED'
            : hasFailedWrite
              ? 'FAILED'
              : 'NO_NEW_DATA',
        updatedFields,
      };
    } catch (error) {
      if (error instanceof UnipileRateLimitError) {
        accountCursor.index += 1;
        continue;
      }

      console.warn(
        `[linkedin] could not enrich person ${person.id}: ${error instanceof Error ? error.message : String(error)}`,
      );

      return { personId: person.id, status: 'FAILED', updatedFields: [] };
    }
  }

  return {
    personId: person.id,
    status: 'LOOKUP_LIMIT_REACHED',
    updatedFields: [],
  };
};

export const enrichLinkedinPeople = async ({
  personIds,
  userWorkspaceId,
  deadlineAtMs,
}: {
  personIds: string[];
  userWorkspaceId: string | null;
  deadlineAtMs: number;
}): Promise<LinkedinPeopleEnrichmentSummary> => {
  const unipileAccountIds = await findLinkedinEnrichmentAccountIds({
    userWorkspaceId,
  });

  if (unipileAccountIds.length === 0) {
    throw new LinkedinEnrichmentUnavailableError();
  }

  const uniquePersonIds = [...new Set(personIds.filter(isNonEmptyString))];
  const processablePersonIds = uniquePersonIds.slice(
    0,
    LINKEDIN_ENRICH_PEOPLE_MAX_COUNT,
  );
  const personById = new Map(
    processablePersonIds.length > 0
      ? (
          await findEnrichablePeople({
            personIds: processablePersonIds,
            runAs: 'user',
            deadlineAtMs,
          })
        ).map((person) => [person.id, person])
      : [],
  );
  const accountCursor = { unipileAccountIds, index: 0 };
  const results: LinkedinPersonEnrichmentResult[] = [];

  for (const personId of uniquePersonIds) {
    const person = personById.get(personId);
    const linkedinUserId = getLinkedinProfileSlug(
      person?.linkedinLink?.primaryLinkUrl ?? '',
    );

    if (
      !processablePersonIds.includes(personId) ||
      Date.now() >= deadlineAtMs
    ) {
      results.push({ personId, status: 'NOT_PROCESSED', updatedFields: [] });
    } else if (!isDefined(person)) {
      results.push({ personId, status: 'NOT_FOUND', updatedFields: [] });
    } else if (!hasEmptyEnrichableField(person)) {
      results.push({ personId, status: 'NO_EMPTY_FIELD', updatedFields: [] });
    } else if (!isNonEmptyString(linkedinUserId)) {
      results.push({
        personId,
        status: 'NO_LINKEDIN_PROFILE',
        updatedFields: [],
      });
    } else {
      results.push(
        await enrichPersonWithAvailableAccount({
          person,
          linkedinUserId,
          accountCursor,
          deadlineAtMs,
        }),
      );
    }
  }

  return {
    enrichedCount: results.filter(({ status }) => status === 'ENRICHED').length,
    results,
  };
};
