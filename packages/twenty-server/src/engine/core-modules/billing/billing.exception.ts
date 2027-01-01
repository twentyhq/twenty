/* @license Enterprise */

import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { assertUnreachable } from 'twenty-shared/utils';

import { BILLING_SEAT_LIMIT_REACHED_MESSAGE } from 'src/engine/core-modules/billing/constants/billing-seat-limit-reached-message.constant';
import { getBillingExceptionStatusCode } from 'src/engine/core-modules/billing/utils/get-billing-exception-status-code.util';
import { CustomException } from 'src/utils/custom-exception';

export enum BillingExceptionCode {
  BILLING_CUSTOMER_NOT_FOUND = 'BILLING_CUSTOMER_NOT_FOUND',
  BILLING_PLAN_NOT_FOUND = 'BILLING_PLAN_NOT_FOUND',
  BILLING_PLAN_NOT_ALLOWED = 'BILLING_PLAN_NOT_ALLOWED',
  BILLING_PRODUCT_NOT_FOUND = 'BILLING_PRODUCT_NOT_FOUND',
  BILLING_PRICE_NOT_FOUND = 'BILLING_PRICE_NOT_FOUND',
  BILLING_SUBSCRIPTION_NOT_FOUND = 'BILLING_SUBSCRIPTION_NOT_FOUND',
  BILLING_SUBSCRIPTION_ITEM_NOT_FOUND = 'BILLING_SUBSCRIPTION_ITEM_NOT_FOUND',
  BILLING_SUBSCRIPTION_INVALID = 'BILLING_SUBSCRIPTION_INVALID',
  BILLING_SUBSCRIPTION_ALREADY_EXISTS = 'BILLING_SUBSCRIPTION_ALREADY_EXISTS',
  BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND = 'BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND',
  BILLING_CUSTOMER_EVENT_WORKSPACE_NOT_FOUND = 'BILLING_CUSTOMER_EVENT_WORKSPACE_NOT_FOUND',
  BILLING_MISSING_REQUEST_BODY = 'BILLING_MISSING_REQUEST_BODY',
  BILLING_UNHANDLED_ERROR = 'BILLING_UNHANDLED_ERROR',
  BILLING_STRIPE_ERROR = 'BILLING_STRIPE_ERROR',
  BILLING_SUBSCRIPTION_NOT_IN_TRIAL_PERIOD = 'BILLING_SUBSCRIPTION_NOT_IN_TRIAL_PERIOD',
  BILLING_SUBSCRIPTION_ITEM_INVALID = 'BILLING_SUBSCRIPTION_ITEM_INVALID',
  BILLING_PRICE_INVALID_TIERS = 'BILLING_PRICE_INVALID_TIERS',
  BILLING_PRICE_INVALID = 'BILLING_PRICE_INVALID',
  BILLING_PRODUCT_METADATA_INVALID = 'BILLING_PRODUCT_METADATA_INVALID',
  BILLING_SUBSCRIPTION_PHASE_NOT_FOUND = 'BILLING_SUBSCRIPTION_PHASE_NOT_FOUND',
  BILLING_TOO_MUCH_SUBSCRIPTIONS_FOUND = 'BILLING_TOO_MUCH_SUBSCRIPTIONS_FOUND',
  BILLING_SUBSCRIPTION_INACTIVE = 'BILLING_SUBSCRIPTION_INACTIVE',
  BILLING_SUBSCRIPTION_NOT_CANCELED = 'BILLING_SUBSCRIPTION_NOT_CANCELED',
  BILLING_CREDIT_AMOUNT_INVALID = 'BILLING_CREDIT_AMOUNT_INVALID',
  BILLING_CREDIT_GRANT_NOT_FOUND = 'BILLING_CREDIT_GRANT_NOT_FOUND',
  BILLING_CREDIT_GRANT_VALIDITY_INVALID = 'BILLING_CREDIT_GRANT_VALIDITY_INVALID',
  BILLING_USAGE_UNAVAILABLE = 'BILLING_USAGE_UNAVAILABLE',
  BILLING_CREDIT_GRANT_TYPE_NOT_GRANTABLE = 'BILLING_CREDIT_GRANT_TYPE_NOT_GRANTABLE',
  BILLING_UPGRADE_INVOICE_PAYMENT_FAILED = 'BILLING_UPGRADE_INVOICE_PAYMENT_FAILED',
  BILLING_UPGRADE_INVOICE_VOID_FAILED = 'BILLING_UPGRADE_INVOICE_VOID_FAILED',
  BILLING_CREDIT_TOP_UP_NOT_GRANTED = 'BILLING_CREDIT_TOP_UP_NOT_GRANTED',
  BILLING_SEAT_LIMIT_REACHED = 'BILLING_SEAT_LIMIT_REACHED',
  BILLING_ARRANGEMENT_INVALID = 'BILLING_ARRANGEMENT_INVALID',
  BILLING_ARRANGEMENT_OVERLAP = 'BILLING_ARRANGEMENT_OVERLAP',
  BILLING_ARRANGEMENT_NOT_FOUND = 'BILLING_ARRANGEMENT_NOT_FOUND',
  BILLING_ARRANGEMENT_NOT_MANAGEABLE = 'BILLING_ARRANGEMENT_NOT_MANAGEABLE',
  BILLING_ARRANGEMENT_SEAT_CAP_BELOW_MEMBERS = 'BILLING_ARRANGEMENT_SEAT_CAP_BELOW_MEMBERS',
  BILLING_PARTNER_CODE_INVALID = 'BILLING_PARTNER_CODE_INVALID',
  BILLING_PARTNER_CODE_LOCKED = 'BILLING_PARTNER_CODE_LOCKED',
  BILLING_PARTNER_CODE_NOT_ELIGIBLE = 'BILLING_PARTNER_CODE_NOT_ELIGIBLE',
  BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED = 'BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED',
}

const getBillingExceptionUserFriendlyMessage = (code: BillingExceptionCode) => {
  switch (code) {
    case BillingExceptionCode.BILLING_CUSTOMER_NOT_FOUND:
      return msg`Billing customer not found.`;
    case BillingExceptionCode.BILLING_PLAN_NOT_FOUND:
      return msg`Billing plan not found.`;
    case BillingExceptionCode.BILLING_PLAN_NOT_ALLOWED:
      return msg`This plan is not available.`;
    case BillingExceptionCode.BILLING_PRODUCT_NOT_FOUND:
      return msg`Billing product not found.`;
    case BillingExceptionCode.BILLING_PRICE_NOT_FOUND:
      return msg`Billing price not found.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_FOUND:
      return msg`Subscription not found.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ITEM_NOT_FOUND:
      return msg`Subscription item not found.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_INVALID:
      return msg`Invalid subscription.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ALREADY_EXISTS:
      return msg`This workspace already has a subscription.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_EVENT_WORKSPACE_NOT_FOUND:
      return msg`Workspace not found for subscription event.`;
    case BillingExceptionCode.BILLING_CUSTOMER_EVENT_WORKSPACE_NOT_FOUND:
      return msg`Workspace not found for customer event.`;
    case BillingExceptionCode.BILLING_MISSING_REQUEST_BODY:
      return msg`Missing request body.`;
    case BillingExceptionCode.BILLING_UNHANDLED_ERROR:
      return msg`An unexpected billing error occurred.`;
    case BillingExceptionCode.BILLING_STRIPE_ERROR:
      return msg`A payment processing error occurred.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_IN_TRIAL_PERIOD:
      return msg`Subscription is not in trial period.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_ITEM_INVALID:
      return msg`Invalid subscription item.`;
    case BillingExceptionCode.BILLING_PRICE_INVALID_TIERS:
      return msg`Invalid pricing tiers.`;
    case BillingExceptionCode.BILLING_PRICE_INVALID:
      return msg`Invalid price.`;
    case BillingExceptionCode.BILLING_PRODUCT_METADATA_INVALID:
      return msg`Invalid billing product metadata.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_PHASE_NOT_FOUND:
      return msg`Subscription phase not found.`;
    case BillingExceptionCode.BILLING_TOO_MUCH_SUBSCRIPTIONS_FOUND:
      return msg`Multiple subscriptions found where one was expected.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_INACTIVE:
      return msg`This workspace has no active subscription.`;
    case BillingExceptionCode.BILLING_SUBSCRIPTION_NOT_CANCELED:
      return msg`Workspace cannot be deleted: subscription is not yet canceled.`;
    case BillingExceptionCode.BILLING_CREDIT_AMOUNT_INVALID:
      return msg`Invalid credit amount.`;
    case BillingExceptionCode.BILLING_CREDIT_GRANT_NOT_FOUND:
      return msg`Credit grant not found.`;
    case BillingExceptionCode.BILLING_CREDIT_GRANT_VALIDITY_INVALID:
      return msg`Credit grant must expire after it becomes effective.`;
    case BillingExceptionCode.BILLING_USAGE_UNAVAILABLE:
      return msg`Usage could not be read. Please try again later.`;
    case BillingExceptionCode.BILLING_CREDIT_GRANT_TYPE_NOT_GRANTABLE:
      return msg`This kind of credit grant cannot be created by hand.`;
    case BillingExceptionCode.BILLING_UPGRADE_INVOICE_PAYMENT_FAILED:
      return msg`Your payment method was declined. Please update it and try again.`;
    case BillingExceptionCode.BILLING_UPGRADE_INVOICE_VOID_FAILED:
      return msg`An unexpected billing error occurred. Please contact support.`;
    case BillingExceptionCode.BILLING_ARRANGEMENT_INVALID:
      return msg`This billing arrangement has invalid settings.`;
    case BillingExceptionCode.BILLING_ARRANGEMENT_OVERLAP:
      return msg`This workspace already has an arrangement of this type over that period.`;
    case BillingExceptionCode.BILLING_ARRANGEMENT_NOT_FOUND:
      return msg`Billing arrangement not found.`;
    case BillingExceptionCode.BILLING_ARRANGEMENT_NOT_MANAGEABLE:
      return msg`This kind of billing arrangement cannot be created or ended by hand.`;
    case BillingExceptionCode.BILLING_ARRANGEMENT_SEAT_CAP_BELOW_MEMBERS:
      return msg`This change would bill more members than the hard seat cap allows.`;
    case BillingExceptionCode.BILLING_CREDIT_TOP_UP_NOT_GRANTED:
      return msg`Your purchased credits could not be added. Please contact support.`;
    case BillingExceptionCode.BILLING_PARTNER_CODE_INVALID:
      return msg`This partner code is not valid.`;
    case BillingExceptionCode.BILLING_PARTNER_CODE_LOCKED:
      return msg`The partner code can no longer be added or changed. Please contact support.`;
    case BillingExceptionCode.BILLING_PARTNER_CODE_NOT_ELIGIBLE:
      return msg`Partner codes only apply to new Twenty customers.`;
    case BillingExceptionCode.BILLING_SEAT_LIMIT_REACHED:
      return BILLING_SEAT_LIMIT_REACHED_MESSAGE;
    case BillingExceptionCode.BILLING_CREDIT_ONE_TIME_TOP_UP_NOT_ALLOWED:
      return msg`Credits can only be bought on an active USD subscription charged to a saved payment method.`;
    default:
      assertUnreachable(code);
  }
};

export class BillingException extends CustomException<BillingExceptionCode> {
  constructor(
    message: string,
    code: BillingExceptionCode,
    { userFriendlyMessage }: { userFriendlyMessage?: MessageDescriptor } = {},
  ) {
    super(message, code, {
      userFriendlyMessage:
        userFriendlyMessage ?? getBillingExceptionUserFriendlyMessage(code),
    });
    this.statusCode = getBillingExceptionStatusCode(this);
  }
}
