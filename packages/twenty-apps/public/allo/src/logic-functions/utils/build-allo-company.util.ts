import { isNonEmptyString } from '@sniptt/guards';

import { type AlloCompany } from 'src/logic-functions/services/allo-api.service';
import { toTrimmedOrNull } from 'src/logic-functions/utils/to-trimmed-or-null.util';

export type PushableCompany = {
  name?: string | null;
  domainName?: { primaryLinkUrl?: string | null } | null;
};

export type PushableCompanyRecord = PushableCompany & {
  id: string;
  alloCompanyId?: string | null;
};

export const buildAlloCompany = ({
  name,
  domainName,
}: PushableCompany): AlloCompany | null => {
  const trimmedName = toTrimmedOrNull(name);

  if (!isNonEmptyString(trimmedName)) {
    return null;
  }

  return {
    name: trimmedName,
    website: toTrimmedOrNull(domainName?.primaryLinkUrl),
  };
};
