import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ENRICHMENT_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-enrichment-daily-profile-lookup-limit.constant';
import { EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS } from 'src/constants/empty-enrichable-person-field-filters.constant';
import { buildLinkedinPersonEnrichment } from 'src/logic-functions/utils/build-linkedin-person-enrichment.util';
import { getLinkedinEnrichedPersonKey } from 'src/logic-functions/utils/get-linkedin-enriched-person-key.util';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { findEnrichablePerson } from 'src/logic-functions/utils/find-enrichable-person.util';
import { hasEmptyEnrichableField } from 'src/logic-functions/utils/has-empty-enrichable-field.util';
import { setEmptyPersonFieldOrWarn } from 'src/logic-functions/utils/set-empty-person-field-or-warn.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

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

  const person = await findEnrichablePerson({ personId, deadlineAtMs });

  if (!isDefined(person)) {
    return;
  }

  if (!hasEmptyEnrichableField(person)) {
    await kv.set(enrichedPersonKey, true);

    return;
  }

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_ENRICHMENT_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const { jobTitle, email, phoneNumber } = buildLinkedinPersonEnrichment(
    await getUnipileUser({
      accountId: unipileAccountId,
      userId: providerUserId,
      deadlineAtMs,
      withSections: ['linkedin_experience_preview'],
    }),
  );

  if (isDefined(jobTitle) && !isNonEmptyString(person.jobTitle)) {
    await setEmptyPersonFieldOrWarn({
      personId,
      field: 'job title',
      emptyFieldFilter: EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS.jobTitle,
      data: { jobTitle },
      deadlineAtMs,
    });
  }

  if (isDefined(email) && !isNonEmptyString(person.emails?.primaryEmail)) {
    await setEmptyPersonFieldOrWarn({
      personId,
      field: 'email',
      emptyFieldFilter: EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS.email,
      data: { emails: { primaryEmail: email } },
      deadlineAtMs,
    });
  }

  if (
    isDefined(phoneNumber) &&
    !isNonEmptyString(person.phones?.primaryPhoneNumber)
  ) {
    await setEmptyPersonFieldOrWarn({
      personId,
      field: 'phone',
      emptyFieldFilter: EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS.phone,
      data: { phones: { primaryPhoneNumber: phoneNumber } },
      deadlineAtMs,
    });
  }

  await kv.set(enrichedPersonKey, true);

  console.log(`[linkedin] enriched person ${personId} from LinkedIn`);
};
