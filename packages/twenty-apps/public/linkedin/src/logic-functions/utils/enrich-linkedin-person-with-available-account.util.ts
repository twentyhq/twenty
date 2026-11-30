import { kv } from 'twenty-sdk/logic-function';

import { type EnrichablePersonRecord } from 'src/logic-functions/types/enrichable-person-record.type';
import {
  type LinkedinPersonEnrichmentField,
  type LinkedinPersonEnrichmentResult,
  type LinkedinPersonEnrichmentStatus,
} from 'src/logic-functions/types/linkedin-person-enrichment-result.type';
import { fillEmptyLinkedinPersonFields } from 'src/logic-functions/utils/fill-empty-linkedin-person-fields.util';
import { getLinkedinEnrichedPersonKey } from 'src/logic-functions/utils/get-linkedin-enriched-person-key.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const getLinkedinPersonEnrichmentStatus = ({
  updatedFields,
  hasFailedWrite,
}: {
  updatedFields: LinkedinPersonEnrichmentField[];
  hasFailedWrite: boolean;
}): LinkedinPersonEnrichmentStatus => {
  if (updatedFields.length > 0) {
    return 'ENRICHED';
  }

  return hasFailedWrite ? 'FAILED' : 'NO_NEW_DATA';
};

type LinkedinEnrichmentAccountCursor = {
  unipileAccountIds: string[];
  index: number;
};

export const enrichLinkedinPersonWithAvailableAccount = async ({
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
        status: getLinkedinPersonEnrichmentStatus({
          updatedFields,
          hasFailedWrite,
        }),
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
