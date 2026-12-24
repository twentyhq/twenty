import { gql } from '@apollo/client';

export const APPLICATION_REGISTRATION_FRAGMENT = gql`
  fragment ApplicationRegistrationFragment on ApplicationRegistration {
    id
    universalIdentifier
    name
    logoUrl
    galleryImagesUrls
    oAuthClientId
    oAuthRedirectUris
    oAuthScopes
    sourceType
    sourcePackage
    latestAvailableVersion
    isListed
    isPreInstalled
    isConfigured
    billingPrices {
      universalIdentifier
      label
      type
      billingPeriod
      amountCents
      currency
      per
      freeQuantity
    }
    ownerWorkspaceId
    createdAt
    updatedAt
  }
`;
