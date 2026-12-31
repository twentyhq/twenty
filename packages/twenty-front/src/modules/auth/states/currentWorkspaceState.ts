import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import {
  type Application,
  type Role,
  type Workspace,
} from '~/generated-metadata/graphql';

export type CurrentWorkspace = Pick<
  Workspace,
  | 'id'
  | 'inviteHash'
  | 'logo'
  | 'accentColor'
  | 'uiScale'
  | 'displayName'
  | 'allowImpersonation'
  | 'featureFlags'
  | 'activationStatus'
  | 'billingSubscriptions'
  | 'billingEntitlements'
  | 'billingCustomer'
  | 'currentBillingSubscription'
  | 'isTrialAvailable'
  | 'workspaceMembersCount'
  | 'isPublicInviteLinkEnabled'
  | 'isCampaignClickTrackingEnabled'
  | 'isCampaignOpenTrackingEnabled'
  | 'workspaceDiscoverability'
  | 'isGoogleAuthEnabled'
  | 'isGoogleAuthBypassEnabled'
  | 'isMicrosoftAuthEnabled'
  | 'isMicrosoftAuthBypassEnabled'
  | 'isPasswordAuthEnabled'
  | 'isPasswordAuthBypassEnabled'
  | 'isCustomDomainEnabled'
  | 'iframeMediaPermissions'
  | 'hasValidSignedEnterpriseKey'
  | 'hasValidEnterpriseValidityToken'
  | 'subdomain'
  | 'customDomain'
  | 'workspaceUrls'
  | 'isTwoFactorAuthenticationEnforced'
  | 'isOAuthClientInstallRestricted'
  | 'trashRetentionDays'
  | 'eventLogRetentionDays'
  | 'aiChatModelTier'
  | 'aiChatAssistantProfile'
  | 'aiChatDirectMessageAssistantMode'
  | 'aiChatInboxAssistantMode'
  | 'aiAgentModelTier'
  | 'isAutoModelSelectionEnabled'
  | 'aiModelIdByTier'
  | 'aiAdditionalInstructions'
  | 'aiDataPolicy'
  | 'editableProfileFields'
  | 'isInternalImportEnabled'
> & {
  defaultRole?: Omit<
    Role,
    | 'workspaceMembers'
    | 'agents'
    | 'apiKeys'
    | 'canAccessAllAgentChatChannels'
    | 'roleApplications'
    | 'manifest'
  > | null;
  workspaceCustomApplication: Pick<Application, 'id'> | null;
  installedApplications: Pick<
    Application,
    | 'id'
    | 'name'
    | 'description'
    | 'universalIdentifier'
    | 'logoUrl'
    | 'createdAt'
    | 'runHealthCheckOnUserPreferences'
  >[];
};

export const currentWorkspaceState = createAtomState<CurrentWorkspace | null>({
  key: 'currentWorkspaceState',
  defaultValue: null,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
