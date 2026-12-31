import { gql } from '@apollo/client';

export const DECLINE_OAUTH_CLIENT_INSTALL_REQUEST = gql`
  mutation DeclineOAuthClientInstallRequest($id: UUID!) {
    declineOAuthClientInstallRequest(id: $id)
  }
`;
