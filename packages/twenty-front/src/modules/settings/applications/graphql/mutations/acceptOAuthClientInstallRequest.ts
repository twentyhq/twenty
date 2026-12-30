import { gql } from '@apollo/client';

export const ACCEPT_OAUTH_CLIENT_INSTALL_REQUEST = gql`
  mutation AcceptOAuthClientInstallRequest($id: UUID!) {
    acceptOAuthClientInstallRequest(id: $id)
  }
`;
