import { isNonEmptyString } from '@sniptt/guards';
import { getDomainFromEmail, isWorkDomain } from 'twenty-shared/utils';

// Same personal-provider list as the rest of Twenty, so a gmail sender never matches a company
export const getCompanyDomain = (emailAddress: string): string | null => {
  const domain = getDomainFromEmail(emailAddress)?.trim().toLowerCase();

  return isNonEmptyString(domain) && isWorkDomain(domain) ? domain : null;
};
