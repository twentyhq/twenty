import { gql } from '@apollo/client';

export const APPLICATION_CONNECTION_PROVIDER_FRAGMENT = gql`
  fragment ApplicationConnectionProviderFragment on ApplicationConnectionProvider {
    id
    applicationId
    type
    name
    displayName
    scope
    allowMultipleConnections
    logoUrl
    hasConnectionCheck
    oauth {
      scopes
      isClientCredentialsConfigured
    }
  }
`;
