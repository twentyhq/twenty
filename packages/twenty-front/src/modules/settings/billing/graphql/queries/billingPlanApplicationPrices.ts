import { gql } from '@apollo/client';

export const BILLING_PLAN_APPLICATION_PRICES = gql`
  query BillingPlanApplicationPrices {
    billingPlanApplicationPrices {
      applicationUniversalIdentifier
      applicationName
      price {
        universalIdentifier
        label
        amountCents
        currency
        per
        freeQuantity
      }
      planInclusions {
        planKey
        includedPerWorkspaceMember
        includedPerWorkspace
        isFullyIncluded
      }
    }
  }
`;
