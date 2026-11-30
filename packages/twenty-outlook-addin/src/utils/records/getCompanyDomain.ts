import { isNonEmptyString } from '@sniptt/guards';
import { FREE_EMAIL_DOMAINS } from '../../constants/FREE_EMAIL_DOMAINS';

export const getCompanyDomain = (emailAddress: string): string | null => {
  const domain = emailAddress.split('@')[1]?.trim().toLowerCase();

  return !isNonEmptyString(domain) || FREE_EMAIL_DOMAINS.has(domain)
    ? null
    : domain;
};
