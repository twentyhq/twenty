import gql from 'graphql-tag';

export const connectedAccountOwnersOperationFactory = () => ({
  query: gql`
    query BillingApplicationConnectedAccountOwners {
      billingApplicationConnectedAccountOwners {
        billingSubscriptionItemId
        userWorkspaceId
        connectedAccountCount
      }
    }
  `,
});
