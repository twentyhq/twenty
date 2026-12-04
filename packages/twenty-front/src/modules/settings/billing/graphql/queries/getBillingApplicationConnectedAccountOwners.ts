import { gql } from '@apollo/client';

export const GET_BILLING_APPLICATION_CONNECTED_ACCOUNT_OWNERS = gql`
  query GetBillingApplicationConnectedAccountOwners {
    currentWorkspace {
      id
      currentBillingSubscription {
        id
        billingSubscriptionItems {
          id
          applicationConnectedAccountOwners {
            userWorkspaceId
            connectedAccountCount
          }
        }
      }
    }
  }
`;
