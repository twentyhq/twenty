import { isDefined } from 'twenty-shared/utils';

import { type BillingApplicationConnectedAccountOwnerWithName } from '@/settings/billing/types/BillingApplicationConnectedAccountOwnerWithName';
import { type BillingApplicationRow } from '@/settings/billing/types/BillingApplicationRow';
import {
  type BillingApplicationInclusion,
  type BillingSubscriptionItem,
} from '~/generated-metadata/graphql';

export const buildBillingApplicationRows = ({
  applicationSubscriptionItems,
  applicationInclusions,
  connectedAccountOwnersBySubscriptionItemId,
}: {
  applicationSubscriptionItems: Pick<
    BillingSubscriptionItem,
    | 'id'
    | 'quantity'
    | 'unitAmount'
    | 'applicationName'
    | 'applicationLogoUrl'
    | 'applicationPricePer'
  >[];
  applicationInclusions: BillingApplicationInclusion[];
  connectedAccountOwnersBySubscriptionItemId: Map<
    string,
    BillingApplicationConnectedAccountOwnerWithName[]
  >;
}): BillingApplicationRow[] => {
  const billedRows = applicationSubscriptionItems.map(
    ({
      id,
      quantity,
      unitAmount,
      applicationName,
      applicationLogoUrl,
      applicationPricePer,
    }) => {
      const inclusion = applicationInclusions.find(
        ({ billingSubscriptionItemId }) => billingSubscriptionItemId === id,
      );

      return {
        id,
        applicationName,
        applicationLogoUrl,
        applicationPricePer,
        billedQuantity: quantity ?? 0,
        freeQuantity: inclusion?.freeQuantity ?? 0,
        includedInPlanQuantity: inclusion?.includedInPlanQuantity ?? 0,
        unitAmount: unitAmount ?? 0,
        connectedAccountOwners:
          connectedAccountOwnersBySubscriptionItemId.get(id),
      };
    },
  );

  const unbilledRows = applicationInclusions
    .filter(
      ({ billingSubscriptionItemId }) => !isDefined(billingSubscriptionItemId),
    )
    .map(
      ({
        applicationId,
        applicationName,
        priceUniversalIdentifier,
        pricePer,
        freeQuantity,
        includedInPlanQuantity,
      }) => ({
        id: `${applicationId}-${priceUniversalIdentifier}`,
        applicationId,
        applicationName,
        applicationPricePer: pricePer,
        billedQuantity: 0,
        freeQuantity,
        includedInPlanQuantity,
        unitAmount: 0,
      }),
    );

  return [...billedRows, ...unbilledRows];
};
