/* @license Enterprise */

import { CurrencyCode } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type BillingSubscriptionEntity } from 'src/engine/core-modules/billing/entities/billing-subscription.entity';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';
import { isSendInvoiceSubscription } from 'src/engine/core-modules/billing/utils/is-send-invoice-subscription.util';

export const isCreditOneTimeTopUpAllowedForSubscription = (
  subscription: Pick<
    BillingSubscriptionEntity,
    | 'status'
    | 'cancelAt'
    | 'cancelAtPeriodEnd'
    | 'collectionMethod'
    | 'currency'
  >,
): boolean =>
  subscription.status === SubscriptionStatus.Active &&
  !subscription.cancelAtPeriodEnd &&
  !isDefined(subscription.cancelAt) &&
  !isSendInvoiceSubscription(subscription) &&
  subscription.currency === CurrencyCode.USD;
