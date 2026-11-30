/* @license Enterprise */

import { isNull } from '@sniptt/guards';

import type Stripe from 'stripe';

import { SUBSCRIPTION_CYCLE_BILLING_REASON } from 'src/engine/core-modules/billing/constants/subscription-cycle-billing-reason.constant';

// Renewals only: a declined upgrade invoice also has no retry scheduled until we void it
export const isInvoiceRetriesExhausted = (
  invoice: Pick<
    Stripe.Invoice,
    | 'status'
    | 'collection_method'
    | 'billing_reason'
    | 'attempt_count'
    | 'next_payment_attempt'
  >,
): boolean =>
  invoice.status === 'open' &&
  invoice.collection_method === 'charge_automatically' &&
  invoice.billing_reason === SUBSCRIPTION_CYCLE_BILLING_REASON &&
  invoice.attempt_count > 0 &&
  isNull(invoice.next_payment_attempt);
