import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinCompanyIdentifier } from 'src/logic-functions/utils/get-linkedin-company-identifier.util';
import { getUnipileCompany } from 'src/unipile/utils/get-unipile-company.util';

export const getLinkedinActionCompanyOrThrow = async ({
  companyProfileUrl,
  unipileAccountId,
  deadlineAtMs,
}: {
  companyProfileUrl: unknown;
  unipileAccountId: string;
  deadlineAtMs: number;
}) => {
  const companyIdentifier = getLinkedinCompanyIdentifier(companyProfileUrl);

  if (!isDefined(companyIdentifier)) {
    throw new Error(
      `"${String(companyProfileUrl ?? '')}" is not a LinkedIn company URL.`,
    );
  }

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  return getUnipileCompany({
    accountId: unipileAccountId,
    companyId: companyIdentifier,
    deadlineAtMs,
  });
};
