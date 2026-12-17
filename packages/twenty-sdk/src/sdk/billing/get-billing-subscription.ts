import {
  isBoolean,
  isNull,
  isNumber,
  isObject,
  isString,
} from '@sniptt/guards';

import { getApplicationApiConfigOrThrow } from '@/sdk/logic-function/utils/get-application-api-config-or-throw.util';

const BILLING_SUBSCRIPTION_TIMEOUT_MS = 5_000;

export type BillingSubscription = {
  planKey: string | null;
  isTrialing: boolean;
  seats: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
};

const isBillingSubscription = (
  value: unknown,
): value is BillingSubscription => {
  if (!isObject(value)) {
    return false;
  }

  const { planKey, isTrialing, seats, currentPeriodStart, currentPeriodEnd } =
    value as Record<string, unknown>;

  return (
    (isNull(planKey) || isString(planKey)) &&
    isBoolean(isTrialing) &&
    isNumber(seats) &&
    isString(currentPeriodStart) &&
    isString(currentPeriodEnd)
  );
};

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

    const body = (await response.json()) as { subscription?: unknown };

    if (isNull(body?.subscription)) {
      return null;
    }

    if (!isBillingSubscription(body?.subscription)) {
      throw new Error(
        'getBillingSubscription() failed: unexpected response shape',
      );
    }

    return body.subscription;
  };
