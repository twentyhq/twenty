import gql from 'graphql-tag';

export const connectedAccountOwnersOperationFactory = () => ({
  query: gql`
    query ConnectedAccountOwners {
      currentWorkspace {
        currentBillingSubscription {
          applicationConnectedAccountOwners {
            billingSubscriptionItemId
            userWorkspaceId
            connectedAccountCount
          }
        }
      }
    }
  `,
});
