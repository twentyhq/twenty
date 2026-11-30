/* @license Enterprise */

import type Stripe from 'stripe';

export type WorkspaceActivationSubscription = Pick<
  Stripe.Subscription,
  'id' | 'status' | 'trial_end' | 'cancel_at_period_end' | 'canceled_at'
>;
