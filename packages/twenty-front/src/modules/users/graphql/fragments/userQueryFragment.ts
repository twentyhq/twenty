import {
  AVAILABLE_WORKSPACE_FOR_AUTH_FRAGMENT,
  AVAILABLE_WORKSPACES_FOR_AUTH_FRAGMENT,
} from '@/auth/graphql/fragments/authFragments';
import { INBOX_ATTENTION_PREFERENCES_FRAGMENT } from '@/settings/experience/graphql/fragments/inboxAttentionPreferencesFragment';
import { ROLE_FRAGMENT } from '@/settings/roles/graphql/fragments/roleFragment';
import { ROW_LEVEL_PERMISSION_PREDICATE_FRAGMENT } from '@/settings/roles/graphql/fragments/rowLevelPermissionPredicateFragment';
import { ROW_LEVEL_PERMISSION_PREDICATE_GROUP_FRAGMENT } from '@/settings/roles/graphql/fragments/rowLevelPermissionPredicateGroupFragment';
import { BILLING_SUBSCRIPTION_FRAGMENT } from '@/users/graphql/fragments/billingSubscriptionsFragment';
import { CURRENT_BILLING_SUBSCRIPTION_FRAGMENT } from '@/users/graphql/fragments/currentBillingSubscriptionFragment';
import { WORKSPACE_URLS_FRAGMENT } from '@/users/graphql/fragments/workspaceUrlsFragment';
import { DELETED_WORKSPACE_MEMBER_QUERY_FRAGMENT } from '@/workspace-member/graphql/fragments/deletedWorkspaceMemberQueryFragment';
import { PARTIAL_WORKSPACE_MEMBER_QUERY_FRAGMENT } from '@/workspace-member/graphql/fragments/partialWorkspaceMemberQueryFragment';
import { gql } from '@apollo/client';

export const USER_QUERY_FRAGMENT = gql`
  fragment UserQueryFragment on User {
    id
    firstName
    lastName
    email
    hasPassword
    canAccessFullAdminPanel
    canImpersonate
    canDeleteUser
    supportUserHash
    onboardingStatus
    previousOnboardingStatus
    isWorkspaceCreator
    workspaceMember {
      id
      name {
        firstName
        lastName
      }
      userWorkspaceId
      colorScheme
      uiScale
      openRecordIn
      locale
      timeZone
      dateFormat
      timeFormat
      calendarStartDay
      numberFormat
      recordFields
      roles {
        id
        universalIdentifier
      }
    }
    workspaceMembers {
      ...PartialWorkspaceMemberQueryFragment
    }
    deletedWorkspaceMembers {
      ...DeletedWorkspaceMemberQueryFragment
    }
    currentUserWorkspace {
      id
      permissionFlags
      isImpersonating
      isInboxNotificationPreviewEnabled
      inboxAttentionPreferences {
        ...InboxAttentionPreferencesFragment
      }
      objectRecordsPermissions {
        objectMetadataId
        canCreateAllRecords
        canReadAllRecords
        canUpdateAllRecords
        canSoftDeleteAllRecords
        canDestroyAllRecords
        unreadableFields
        uneditableFields
        canReadSomeRecords
        rowLevelRecordsPermissions {
          ruleId
          canCreateRecords
          canReadRecords
          canUpdateRecords
          canSoftDeleteRecords
          canDestroyRecords
          predicates {
            ...RowLevelPermissionPredicateFragment
          }
          predicateGroups {
            ...RowLevelPermissionPredicateGroupFragment
          }
          unreadableFields
          uneditableFields
        }
      }
      twoFactorAuthenticationMethodSummary {
        twoFactorAuthenticationMethodId
        status
        strategy
      }
    }
    currentWorkspace {
      id
      displayName
      logo
      accentColor
      uiScale
      inviteHash
      allowImpersonation
      activationStatus
      isPublicInviteLinkEnabled
      isCampaignClickTrackingEnabled
      isCampaignOpenTrackingEnabled
      workspaceDiscoverability
      isGoogleAuthEnabled
      isMicrosoftAuthEnabled
      isPasswordAuthEnabled
      isGoogleAuthBypassEnabled
      isMicrosoftAuthBypassEnabled
      isPasswordAuthBypassEnabled
      subdomain
      customDomain
      hasValidSignedEnterpriseKey
      hasValidEnterpriseValidityToken
      workspaceCustomApplication {
        id
      }
      installedApplications {
        runHealthCheckOnUserPreferences
        id
        name
        description
        universalIdentifier
        logoUrl
        createdAt
      }
      isCustomDomainEnabled
      iframeMediaPermissions {
        origin
        microphone
        camera
      }
      workspaceUrls {
        ...WorkspaceUrlsFragment
      }
      featureFlags {
        key
        value
      }
      currentBillingSubscription {
        ...CurrentBillingSubscriptionFragment
      }
      billingCustomer {
        id
        stripeCustomerEmail
        hasPaymentMethod
        userCreditsFallback
      }
      billingSubscriptions {
        ...BillingSubscriptionFragment
      }
      billingEntitlements {
        key
        value
      }
      isTrialAvailable
      workspaceMembersCount
      defaultRole {
        ...RoleFragment
      }
      aiChatModelTier
      aiChatAssistantProfile {
        displayName
        avatarShape
        avatarColor
        avatarFace
        isAvatarAnimated
      }
      aiChatDirectMessageAssistantMode
      aiChatInboxAssistantMode
      aiAgentModelTier
      isAutoModelSelectionEnabled
      aiModelIdByTier
      aiAdditionalInstructions
      aiDataPolicy {
        requiredDataResidencyRegion
        isZeroDataRetentionRequired
        isProductImprovementDataSharingEnabled
      }
      isTwoFactorAuthenticationEnforced
      trashRetentionDays
      eventLogRetentionDays
      editableProfileFields
      isInternalImportEnabled
    }
    availableWorkspaces {
      ...AvailableWorkspacesFragment
    }
    userVars
  }

  ${DELETED_WORKSPACE_MEMBER_QUERY_FRAGMENT}
  ${PARTIAL_WORKSPACE_MEMBER_QUERY_FRAGMENT}
  ${ROW_LEVEL_PERMISSION_PREDICATE_FRAGMENT}
  ${ROW_LEVEL_PERMISSION_PREDICATE_GROUP_FRAGMENT}
  ${WORKSPACE_URLS_FRAGMENT}
  ${ROLE_FRAGMENT}
  ${INBOX_ATTENTION_PREFERENCES_FRAGMENT}
  ${AVAILABLE_WORKSPACES_FOR_AUTH_FRAGMENT}
  ${AVAILABLE_WORKSPACE_FOR_AUTH_FRAGMENT}
  ${CURRENT_BILLING_SUBSCRIPTION_FRAGMENT}
  ${BILLING_SUBSCRIPTION_FRAGMENT}
`;
