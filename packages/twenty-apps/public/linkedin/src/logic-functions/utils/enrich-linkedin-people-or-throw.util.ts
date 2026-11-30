import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type LinkedinEnrichmentAccountScope } from 'src/logic-functions/types/linkedin-enrichment-account-scope.type';
import { LINKEDIN_ENRICH_PEOPLE_MAX_COUNT } from 'src/constants/linkedin-enrich-people-max-count.constant';
import {
  type LinkedinPeopleEnrichmentSummary,
  type LinkedinPersonEnrichmentResult,
} from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { enrichLinkedinPersonWithAvailableAccount } from 'src/logic-functions/utils/enrich-linkedin-person-with-available-account.util';
import { findEnrichablePeople } from 'src/logic-functions/utils/find-enrichable-people.util';
import { hasEmptyEnrichableField } from 'src/logic-functions/utils/has-empty-enrichable-field.util';
import { findLinkedinEnrichmentAccountIds } from 'src/logic-functions/utils/find-linkedin-enrichment-account-ids.util';
import { getLinkedinProfileSlug } from 'src/logic-functions/utils/get-linkedin-profile-slug.util';
import { LinkedinEnrichmentUnavailableError } from 'src/logic-functions/utils/linkedin-enrichment-unavailable-error.util';

export const enrichLinkedinPeopleOrThrow = async ({
  personIds,
  accountScope,
  deadlineAtMs,
}: {
  personIds: string[];
  accountScope: LinkedinEnrichmentAccountScope;
  deadlineAtMs: number;
}): Promise<LinkedinPeopleEnrichmentSummary> => {
  const unipileAccountIds =
    await findLinkedinEnrichmentAccountIds(accountScope);

  if (unipileAccountIds.length === 0) {
    throw new LinkedinEnrichmentUnavailableError();
  }

  const uniquePersonIds = [...new Set(personIds.filter(isNonEmptyString))];
  const processablePersonIds = uniquePersonIds.slice(
    0,
    LINKEDIN_ENRICH_PEOPLE_MAX_COUNT,
  );
  const enrichablePeople =
    processablePersonIds.length > 0
      ? await findEnrichablePeople({
          personIds: processablePersonIds,
          runAs: 'user',
          deadlineAtMs,
        })
      : [];
  const personById = new Map(
    enrichablePeople.map((person) => [person.id, person]),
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
        await enrichLinkedinPersonWithAvailableAccount({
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
