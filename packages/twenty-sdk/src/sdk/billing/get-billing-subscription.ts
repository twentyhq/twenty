import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-shared/utils';

const BILLING_SUBSCRIPTION_TIMEOUT_MS = 5_000;

export type BillingSubscriptionSummary = {
  planKey: string | null;
  isTrialing: boolean;
  seats: number;
  currentPeriodEnd: string | null;
};

// Null when billing is off or the workspace has no subscription. Throws on failure, so an outage never reads as "no subscription"
export const getBillingSubscription =
  async (): Promise<BillingSubscriptionSummary | null> => {
    const client = new MetadataApiClient({
      signal: AbortSignal.timeout(BILLING_SUBSCRIPTION_TIMEOUT_MS),
    });

    const { currentWorkspace } = await client.query({
      currentWorkspace: {
        currentBillingSubscription: {
          status: true,
          currentPeriodEnd: true,
          billingSubscriptionItems: {
            quantity: true,
            billingProduct: { metadata: { planKey: true, productKey: true } },
          },
        },
      },
    });

    const subscription = currentWorkspace.currentBillingSubscription;

    if (!isDefined(subscription)) {
      return null;
    }

    const baseProductSubscriptionItem =
      subscription.billingSubscriptionItems?.find(
        ({ billingProduct }) =>
          billingProduct.metadata.productKey === 'BASE_PRODUCT',
      );

    return {
      planKey:
        baseProductSubscriptionItem?.billingProduct.metadata.planKey ?? null,
      isTrialing: subscription.status === 'Trialing',
      seats: baseProductSubscriptionItem?.quantity ?? 0,
      currentPeriodEnd: subscription.currentPeriodEnd ?? null,
    };
  };
