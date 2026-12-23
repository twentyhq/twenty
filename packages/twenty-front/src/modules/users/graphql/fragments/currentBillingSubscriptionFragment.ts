import { gql } from '@apollo/client';
import { BILLING_SUBSCRIPTION_SCHEDULE_PHASE_FRAGMENT } from '@/settings/billing/graphql/fragments/billingSubscriptionSchedulePhaseFragment';
import { BILLING_SUBSCRIPTION_SCHEDULE_PHASE_ITEM_FRAGMENT } from '@/settings/billing/graphql/fragments/billingSubscriptionSchedulePhaseItemFragment';

export const CURRENT_BILLING_SUBSCRIPTION_FRAGMENT = gql`
  fragment CurrentBillingSubscriptionFragment on BillingSubscription {
    id
    status
    interval
    metadata
    currentPeriodEnd
    cancelAt
    cancelAtPeriodEnd
    collectionMethod
    currency
    hasUserCredits
    phases {
      ...BillingSubscriptionSchedulePhaseFragment
    }
    billingSubscriptionItems {
      id
      hasReachedCurrentPeriodCap
      quantity
      stripePriceId
      unitAmount
      creditAmount
      applicationName
      applicationLogoUrl
      applicationPricePer
      applicationPriceFreeQuantity
      billingProduct {
        name
        description
        images
        metadata {
          productKey
          planKey
          isLegacy
        }
      }
    }
  }

  ${BILLING_SUBSCRIPTION_SCHEDULE_PHASE_ITEM_FRAGMENT}
  ${BILLING_SUBSCRIPTION_SCHEDULE_PHASE_FRAGMENT}
`;
