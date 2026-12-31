import { gql } from '@apollo/client';

export const OAUTH_CLIENT_INSTALL_REQUEST_STATUS = gql`
  query OAuthClientInstallRequestStatus($clientId: String!) {
    oAuthClientInstallRequestStatus(clientId: $clientId)
  }
`;
