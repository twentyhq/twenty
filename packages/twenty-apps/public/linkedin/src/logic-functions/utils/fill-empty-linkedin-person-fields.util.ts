import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS } from 'src/constants/empty-enrichable-person-field-filters.constant';
import { LINKEDIN_ENRICHMENT_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-enrichment-daily-profile-lookup-limit.constant';
import { type EnrichablePersonRecord } from 'src/logic-functions/types/enrichable-person-record.type';
import { type LinkedinEnrichmentRunAs } from 'src/logic-functions/types/linkedin-enrichment-run-as.type';
import { type LinkedinPersonEnrichmentField } from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { buildLinkedinPersonEnrichment } from 'src/logic-functions/utils/build-linkedin-person-enrichment.util';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { setEmptyPersonFieldOrWarn } from 'src/logic-functions/utils/set-empty-person-field-or-warn.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const fillEmptyLinkedinPersonFields = async ({
  unipileAccountId,
  person,
  runAs,
  linkedinUserId,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  person: Pick<EnrichablePersonRecord, 'id' | 'jobTitle' | 'emails' | 'phones'>;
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
      data: { jobTitle },
    },
    {
      field: 'email' as const,
      label: 'email',
      isEmpty: !isNonEmptyString(person.emails?.primaryEmail),
      value: email,
      data: { emails: { primaryEmail: email } },
    },
    {
      field: 'phone' as const,
      label: 'phone',
      isEmpty: !isNonEmptyString(person.phones?.primaryPhoneNumber),
      value: phoneNumber,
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
      emptyFieldFilter:
        EMPTY_ENRICHABLE_PERSON_FIELD_FILTERS[candidateUpdate.field],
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
