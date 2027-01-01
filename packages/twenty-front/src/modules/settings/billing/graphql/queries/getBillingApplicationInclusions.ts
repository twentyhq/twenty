import { gql } from '@apollo/client';

export const GET_BILLING_APPLICATION_INCLUSIONS = gql`
  query GetBillingApplicationInclusions {
    billingApplicationInclusions {
      billingSubscriptionItemId
      applicationId
      applicationName
      priceUniversalIdentifier
      pricePer
      freeQuantity
      includedInPlanQuantity
    }
  }
`;
