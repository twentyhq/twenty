import { isNonEmptyString } from '@sniptt/guards';
import { BILLING_CHECKOUT_SESSION_QUERY_PARAM } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

export const buildEmailVerificationLinkSearchParams = ({
  emailVerificationToken,
  email,
  verifyEmailRedirectPath,
  affiliatePartnerName,
  billingCheckoutSession,
}: {
  emailVerificationToken: string;
  email: string;
  verifyEmailRedirectPath?: string;
  affiliatePartnerName?: string;
  billingCheckoutSession?: string;
}): Record<string, string> => ({
  emailVerificationToken,
  email,
  ...(isDefined(verifyEmailRedirectPath)
    ? { nextPath: verifyEmailRedirectPath }
    : {}),
  ...(isNonEmptyString(affiliatePartnerName)
    ? { via: affiliatePartnerName }
    : {}),
  ...(isNonEmptyString(billingCheckoutSession)
    ? { [BILLING_CHECKOUT_SESSION_QUERY_PARAM]: billingCheckoutSession }
    : {}),
});
