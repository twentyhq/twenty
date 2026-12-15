import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { mapApplicationMonitoringSubscriptionRows } from 'src/engine/core-modules/application/application-monitoring/utils/map-application-monitoring-subscription-rows.util';

const SEAT_PRICE: ApplicationBillingPrice = {
  universalIdentifier: 'seat',
  label: 'Pro seat',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 600,
  per: 'WORKSPACE_MEMBER',
};

const ACCOUNT_PRICE: ApplicationBillingPrice = {
  universalIdentifier: 'account',
  label: 'Recorder account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 900,
  per: 'CONNECTED_ACCOUNT',
};

const ROW = {
  workspaceId: 'workspace-1',
  status: 'active',
  priceUniversalIdentifier: 'seat',
  productName: 'Recorder - Pro seat',
  quantity: '3',
  unitAmount: '600',
  interval: 'month',
};

describe('mapApplicationMonitoringSubscriptionRows', () => {
  it('lists every declared price, even without subscribers', () => {
    expect(
      mapApplicationMonitoringSubscriptionRows({
        rows: [],
        prices: [SEAT_PRICE, ACCOUNT_PRICE],
      }),
    ).toEqual({
      activeSubscriptionCount: 0,
      trialingSubscriptionCount: 0,
      monthlyRecurringRevenueCents: 0,
      prices: [
        expect.objectContaining({
          priceUniversalIdentifier: 'seat',
          label: 'Pro seat',
          amountCents: 600,
          per: 'WORKSPACE_MEMBER',
          activeSubscriptionCount: 0,
        }),
        expect.objectContaining({ priceUniversalIdentifier: 'account' }),
      ],
    });
  });

  it('counts workspaces once, keeps trials out of revenue and spreads yearly prices over 12 months', () => {
    const subscriptions = mapApplicationMonitoringSubscriptionRows({
      rows: [
        ROW,
        {
          ...ROW,
          priceUniversalIdentifier: 'account',
          quantity: '2',
          unitAmount: '10800',
          interval: 'year',
        },
        { ...ROW, workspaceId: 'workspace-2', status: 'trialing' },
        {
          ...ROW,
          workspaceId: 'workspace-3',
          status: 'past_due',
          quantity: '1',
        },
      ],
      prices: [SEAT_PRICE, ACCOUNT_PRICE],
    });

    expect(subscriptions.activeSubscriptionCount).toBe(2);
    expect(subscriptions.trialingSubscriptionCount).toBe(1);
    expect(subscriptions.monthlyRecurringRevenueCents).toBe(
      600 * 3 + 600 + (10800 * 2) / 12,
    );
    expect(subscriptions.prices[0]).toMatchObject({
      activeSubscriptionCount: 2,
      trialingSubscriptionCount: 1,
      billedQuantity: 4,
      monthlyRecurringRevenueCents: 2400,
    });
  });

  it('keeps subscribers of a price dropped from the manifest under its product name', () => {
    expect(
      mapApplicationMonitoringSubscriptionRows({
        rows: [{ ...ROW, priceUniversalIdentifier: 'legacy' }],
        prices: [],
      }).prices,
    ).toEqual([
      expect.objectContaining({
        priceUniversalIdentifier: 'legacy',
        label: 'Recorder - Pro seat',
        amountCents: 600,
        per: null,
        activeSubscriptionCount: 1,
      }),
    ]);
  });
});
