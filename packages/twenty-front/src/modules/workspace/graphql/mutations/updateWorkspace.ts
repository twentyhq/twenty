import { ROLE_FRAGMENT } from '@/settings/roles/graphql/fragments/roleFragment';
import { gql } from '@apollo/client';

export const UPDATE_WORKSPACE = gql`
  ${ROLE_FRAGMENT}
  mutation UpdateWorkspace($input: UpdateWorkspaceInput!) {
    updateWorkspace(data: $input) {
      id
      aiChatAssistantProfile {
        displayName
        avatarShape
        avatarColor
        avatarFace
        isAvatarAnimated
      }
      aiChatDirectMessageAssistantMode
      aiChatInboxAssistantMode
      customDomain
      subdomain
      displayName
      logo
      accentColor
      uiScale
      allowImpersonation
      isPublicInviteLinkEnabled
      isCampaignClickTrackingEnabled
      isCampaignOpenTrackingEnabled
      workspaceDiscoverability
      isGoogleAuthEnabled
      isMicrosoftAuthEnabled
      isPasswordAuthEnabled
      isTwoFactorAuthenticationEnforced
      isOAuthClientInstallRestricted
      isInternalImportEnabled
      defaultRole {
        ...RoleFragment
      }
    }
  }
`;
