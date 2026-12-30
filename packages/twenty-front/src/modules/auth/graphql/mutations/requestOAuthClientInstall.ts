import { gql } from '@apollo/client';

export const REQUEST_OAUTH_CLIENT_INSTALL = gql`
  mutation RequestOAuthClientInstall($clientId: String!) {
    requestOAuthClientInstall(clientId: $clientId)
  }
`;
