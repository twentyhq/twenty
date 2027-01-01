import gql from 'graphql-tag';

export const MARKETPLACE_APP_FRAGMENT = gql`
  fragment MarketplaceAppFields on MarketplaceApp {
    id
    name
    description
    author
    categories
    logoUrl
    connectUrl
    sourcePackage
    isListed
    hasMcpServers
  }
`;
