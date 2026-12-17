import { isBoolean, isNull, isNumber, isString } from '@sniptt/guards';
import { type BillingSubscription } from 'twenty-shared/application-runtime';
import { isPlainObject } from 'twenty-shared/utils';

import { getApplicationApiConfigOrThrow } from '@/sdk/logic-function/utils/get-application-api-config-or-throw.util';

const BILLING_SUBSCRIPTION_TIMEOUT_MS = 5_000;

const isBillingSubscription = (value: unknown): value is BillingSubscription =>
  isPlainObject(value) &&
  (isNull(value.planKey) || isString(value.planKey)) &&
  isBoolean(value.isTrialing) &&
  isNumber(value.seats) &&
  isString(value.currentPeriodStart) &&
  isString(value.currentPeriodEnd);

// Null when billing is off or the workspace has no subscription. Throws on failure, so an outage never reads as "no subscription"
export const getBillingSubscription =
  async (): Promise<BillingSubscription | null> => {
    const { apiUrl, accessToken } = getApplicationApiConfigOrThrow({
      caller: 'getBillingSubscription',
    });

    const response = await fetch(
      `${apiUrl.replace(/\/$/, '')}/app/billing/subscription`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(BILLING_SUBSCRIPTION_TIMEOUT_MS),
      },
    );

    if (!response.ok) {
      throw new Error(
        `getBillingSubscription() failed: HTTP ${response.status} ${response.statusText}`,
      );
    }

    const body: unknown = await response.json();
    const subscription = isPlainObject(body) ? body.subscription : undefined;

    if (isNull(subscription)) {
      return null;
    }

    if (!isBillingSubscription(subscription)) {
      throw new Error(
        'getBillingSubscription() failed: unexpected response shape',
      );
    }

    return subscription;
  };
