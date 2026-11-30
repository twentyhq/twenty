/* @license Enterprise */

import { isNull } from '@sniptt/guards';

import type Stripe from 'stripe';

export const isInvoiceRetriesExhausted = (
  invoice: Pick<
    Stripe.Invoice,
    'status' | 'collection_method' | 'attempt_count' | 'next_payment_attempt'
  >,
): boolean =>
  invoice.status === 'open' &&
  invoice.collection_method === 'charge_automatically' &&
  invoice.attempt_count > 0 &&
  isNull(invoice.next_payment_attempt);
