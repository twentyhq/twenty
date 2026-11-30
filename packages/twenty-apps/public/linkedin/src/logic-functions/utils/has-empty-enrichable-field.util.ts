import { isNonEmptyString } from '@sniptt/guards';

import { type EnrichablePersonRecord } from 'src/logic-functions/types/enrichable-person-record.type';

export const hasEmptyEnrichableField = (
  person: Pick<EnrichablePersonRecord, 'jobTitle' | 'emails' | 'phones'>,
): boolean =>
  !isNonEmptyString(person.jobTitle) ||
  !isNonEmptyString(person.emails?.primaryEmail) ||
  !isNonEmptyString(person.phones?.primaryPhoneNumber);
