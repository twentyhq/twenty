import gql from 'graphql-tag';

export const MARKETPLACE_APP_DETAIL_FRAGMENT = gql`
  fragment MarketplaceAppDetailFields on MarketplaceAppDetail {
    id
    universalIdentifier
    name
    sourceType
    sourcePackage
    latestAvailableVersion
    isListed
    description
    author
    categories
    logoUrl
    websiteUrl
    connectUrl
    aboutDescription
    pricingDescription
    termsUrl
    emailSupport
    issueReportUrl
    galleryImages
    installCount
    requestedCapabilities
    requestedIframeMediaPermissions {
      origin
      microphone
      camera
    }
    billsCredits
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
    planPriceInclusions {
      priceUniversalIdentifier
      isFullyIncluded
      includedPerWorkspaceMember
      includedPerWorkspace
    }
    objects {
      universalIdentifier
    }
    defaultRole
  }
`;
