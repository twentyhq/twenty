import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';

export const toMatchedPerson = ({
  id,
  name,
  companyId,
}: {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  companyId?: string | null;
}): MatchedPerson => ({
  id,
  name: buildFullName([name?.firstName ?? null, name?.lastName ?? null]),
  companyId: companyId ?? null,
});
