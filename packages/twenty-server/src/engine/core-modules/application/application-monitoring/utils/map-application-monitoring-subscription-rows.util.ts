import { type ApplicationBillingPrice } from 'twenty-shared/application';

import {
  type ApplicationMonitoringSubscriptionPriceDTO,
  type ApplicationMonitoringSubscriptionsDTO,
} from 'src/engine/core-modules/application/application-monitoring/dtos/application-monitoring.dto';
import { type ApplicationMonitoringSubscriptionRow } from 'src/engine/core-modules/application/application-monitoring/types/application-monitoring-rows.type';
import { SubscriptionInterval } from 'src/engine/core-modules/billing/enums/billing-subscription-interval.enum';
import { SubscriptionStatus } from 'src/engine/core-modules/billing/enums/billing-subscription-status.enum';

const toEmptyPrice = ({
  priceUniversalIdentifier,
  label,
  amountCents,
  per,
}: Pick<
  ApplicationMonitoringSubscriptionPriceDTO,
  'priceUniversalIdentifier' | 'label' | 'amountCents' | 'per'
>): ApplicationMonitoringSubscriptionPriceDTO => ({
  priceUniversalIdentifier,
  label,
  amountCents,
  per,
  activeSubscriptionCount: 0,
  trialingSubscriptionCount: 0,
  billedQuantity: 0,
  monthlyRecurringRevenueCents: 0,
});

// Declared prices come first, even without subscribers; a price dropped from the manifest keeps its Stripe product name
export const mapApplicationMonitoringSubscriptionRows = ({
  rows,
  prices,
}: {
  rows: ApplicationMonitoringSubscriptionRow[];
  prices: ApplicationBillingPrice[];
}): ApplicationMonitoringSubscriptionsDTO => {
  const priceByKey = new Map(
    prices.map((price) => [
      price.universalIdentifier,
      toEmptyPrice({
        priceUniversalIdentifier: price.universalIdentifier,
        label: price.label,
        amountCents: price.amountCents,
        per: price.per ?? null,
      }),
    ]),
  );
  const activeWorkspaceIds = new Set<string>();
  const trialingWorkspaceIds = new Set<string>();

  for (const row of rows) {
    const key = row.priceUniversalIdentifier ?? row.productName;
    const unitAmountCents = Number(row.unitAmount ?? 0);
    const price =
      priceByKey.get(key) ??
      toEmptyPrice({
        priceUniversalIdentifier: key,
        label: row.productName,
        amountCents: Math.round(unitAmountCents),
        per: null,
      });

    priceByKey.set(key, price);

    if (row.status === SubscriptionStatus.Trialing) {
      price.trialingSubscriptionCount += 1;
      trialingWorkspaceIds.add(row.workspaceId);
      continue;
    }

    const quantity = Number(row.quantity ?? 0);
    const monthsPerInterval =
      row.interval === SubscriptionInterval.Year ? 12 : 1;

    price.activeSubscriptionCount += 1;
    price.billedQuantity += quantity;
    price.monthlyRecurringRevenueCents += Math.round(
      (unitAmountCents * quantity) / monthsPerInterval,
    );
    activeWorkspaceIds.add(row.workspaceId);
  }

  const monitoredPrices = [...priceByKey.values()];

  return {
    activeSubscriptionCount: activeWorkspaceIds.size,
    trialingSubscriptionCount: trialingWorkspaceIds.size,
    monthlyRecurringRevenueCents: monitoredPrices.reduce(
      (total, price) => total + price.monthlyRecurringRevenueCents,
      0,
    ),
    prices: monitoredPrices,
  };
};
