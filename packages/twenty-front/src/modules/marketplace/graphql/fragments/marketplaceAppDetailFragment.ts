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
    category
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
    defaultRoleUniversalIdentifier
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
    roles {
      universalIdentifier
      label
      description
      icon
      canUpdateAllSettings
      canAccessAllTools
      canAccessAllInboxChannels
      canAccessAllApplications
      applicationPermissions {
        applicationUniversalIdentifier
        canAccessApplication
        canAccessAllPermissionFlags
      }
      canReadAllObjectRecords
      canUpdateAllObjectRecords
      canSoftDeleteAllObjectRecords
      canDestroyAllObjectRecords
      permissionFlagUniversalIdentifiers
      objectPermissions {
        universalIdentifier
        objectUniversalIdentifier
        canReadObjectRecords
        canUpdateObjectRecords
        canSoftDeleteObjectRecords
        canDestroyObjectRecords
      }
      fieldPermissions {
        universalIdentifier
        objectUniversalIdentifier
        fieldUniversalIdentifier
        canReadFieldValue
        canUpdateFieldValue
      }
    }
  }
`;
