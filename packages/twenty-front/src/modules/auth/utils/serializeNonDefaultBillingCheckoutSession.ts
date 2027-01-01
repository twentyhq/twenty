import { type BillingCheckoutSession } from '@/auth/types/BillingCheckoutSession';
import { BILLING_CHECKOUT_SESSION_DEFAULT_VALUE } from '@/settings/billing/constants/BillingCheckoutSessionDefaultValue';

export const serializeNonDefaultBillingCheckoutSession = (
  billingCheckoutSession: BillingCheckoutSession,
): string | undefined =>
  billingCheckoutSession === BILLING_CHECKOUT_SESSION_DEFAULT_VALUE
    ? undefined
    : JSON.stringify(billingCheckoutSession);
