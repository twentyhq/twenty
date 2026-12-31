import { gql } from '@apollo/client';

export const PENDING_OAUTH_CLIENT_INSTALL_REQUESTS = gql`
  query PendingOAuthClientInstallRequests {
    pendingOAuthClientInstallRequests {
      id
      userId
      redirectUris
      applicationRegistration {
        id
        name
        logoUrl
        isVerified
        isClaimingVerifiedClientName
      }
    }
  }
`;
