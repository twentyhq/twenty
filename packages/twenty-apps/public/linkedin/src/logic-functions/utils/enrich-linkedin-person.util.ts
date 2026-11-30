import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { fillEmptyLinkedinPersonFields } from 'src/logic-functions/utils/fill-empty-linkedin-person-fields.util';
import { findEnrichablePeople } from 'src/logic-functions/utils/find-enrichable-people.util';
import { getLinkedinEnrichedPersonKey } from 'src/logic-functions/utils/get-linkedin-enriched-person-key.util';
import { hasEmptyEnrichableField } from 'src/logic-functions/utils/has-empty-enrichable-field.util';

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
