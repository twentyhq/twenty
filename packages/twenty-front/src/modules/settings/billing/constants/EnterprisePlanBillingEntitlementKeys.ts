import { BillingEntitlementKey } from '~/generated-metadata/graphql';

export const ENTERPRISE_PLAN_BILLING_ENTITLEMENT_KEYS: BillingEntitlementKey[] =
  [
    BillingEntitlementKey.SSO,
    BillingEntitlementKey.AUDIT_LOGS,
    BillingEntitlementKey.CUSTOM_INDEXES,
  ];
