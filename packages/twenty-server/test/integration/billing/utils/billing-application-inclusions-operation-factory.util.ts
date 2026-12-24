import gql from 'graphql-tag';

export const billingApplicationInclusionsOperationFactory = () => ({
  query: gql`
    query BillingApplicationInclusions {
      billingApplicationInclusions {
        billingSubscriptionItemId
        applicationName
        priceUniversalIdentifier
        pricePer
        freeQuantity
        includedInPlanQuantity
      }
    }
  `,
});
