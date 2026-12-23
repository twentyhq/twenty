/* @license Enterprise */

import { assertUnreachable } from 'twenty-shared/utils';

import {
  BillingException,
  BillingExceptionCode,
} from 'src/engine/core-modules/billing/billing.exception';

export const getBillingExceptionStatusCode = (
  exception: BillingException,
): 400 | 402 | 404 | 500 => {
  switch (exception.code) {
    case BillingExceptionCode.BILLING_CUSTOMER_NOT_FOUND:
    case BillingExceptionCode.BILLING_PRODUCT_NOT_FOUND:
    case BillingExceptionCode.BILLING_PLAN_NOT_FOUND:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ITEM_NOT_FOUND:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_FOUND:
    case BillingExceptionCode.BILLING_CREDIT_GRANT_NOT_FOUND:
    case BillingExceptionCode.BILLING_ARRANGEMENT_NOT_FOUND:
      return 404;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_IN_TRIAL_PERIOD:
    case BillingExceptionCode.BILLING_MISSING_REQUEST_BODY:
    case BillingExceptionCode.BILLING_CREDIT_AMOUNT_INVALID:
    case BillingExceptionCode.BILLING_CREDIT_GRANT_VALIDITY_INVALID:
    case BillingExceptionCode.BILLING_CREDIT_GRANT_TYPE_NOT_GRANTABLE:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ALREADY_EXISTS:
    case BillingExceptionCode.BILLING_PLAN_NOT_ALLOWED:
    case BillingExceptionCode.BILLING_PARTNER_CODE_INVALID:
    case BillingExceptionCode.BILLING_PARTNER_CODE_LOCKED:
    case BillingExceptionCode.BILLING_PARTNER_CODE_NOT_ELIGIBLE:
    case BillingExceptionCode.BILLING_ARRANGEMENT_INVALID:
    case BillingExceptionCode.BILLING_ARRANGEMENT_OVERLAP:
    case BillingExceptionCode.BILLING_ARRANGEMENT_NOT_MANAGEABLE:
    case BillingExceptionCode.BILLING_ARRANGEMENT_SEAT_CAP_BELOW_MEMBERS:
    case BillingExceptionCode.BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED:
      return 400;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_INACTIVE:
    case BillingExceptionCode.BILLING_UPGRADE_INVOICE_PAYMENT_FAILED:
    case BillingExceptionCode.BILLING_SEAT_LIMIT_REACHED:
      return 402;
    case BillingExceptionCode.BILLING_CUSTOMER_EVENT_WORKSPACE_NOT_FOUND:
    case BillingExceptionCode.BILLING_PRICE_NOT_FOUND:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND:
    case BillingExceptionCode.BILLING_UNHANDLED_ERROR:
    case BillingExceptionCode.BILLING_STRIPE_ERROR:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ITEM_INVALID:
    case BillingExceptionCode.BILLING_PRICE_INVALID_TIERS:
    case BillingExceptionCode.BILLING_PRICE_INVALID:
    case BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_PHASE_NOT_FOUND:
    case BillingExceptionCode.BILLING_TOO_MUCH_SUBSCRIPTIONS_FOUND:
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_CANCELED:
    case BillingExceptionCode.BILLING_USAGE_UNAVAILABLE:
    case BillingExceptionCode.BILLING_UPGRADE_INVOICE_VOID_FAILED:
    case BillingExceptionCode.BILLING_CREDIT_TOP_UP_NOT_GRANTED:
      return 500;
    default: {
      return assertUnreachable(exception.code);
    }
  }
};
