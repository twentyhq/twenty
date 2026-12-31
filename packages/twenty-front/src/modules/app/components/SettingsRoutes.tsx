import { Fragment, lazy, Suspense } from 'react';
import {
  createRoutesFromElements,
  Navigate,
  Outlet,
  type Params,
  parsePath,
  Route,
  useLocation,
  useParams,
} from 'react-router-dom';

import {
  type WorkspaceRouteHandle,
  type WorkspaceRouteObject,
} from '@/app/routing/types/WorkspaceRouteObject';
import { SETTINGS_AI_TABS } from '@/settings/ai/constants/SettingsAiTabs';
import { SettingsLegacyAccountsRedirect } from '@/settings/app-preferences/components/SettingsLegacyAccountsRedirect';
import { APP_PREFERENCES_PATH_BY_LEGACY_ACCOUNTS_PATH } from '@/settings/app-preferences/constants/AppPreferencesPathByLegacyAccountsPath';
import { SettingsProtectedRouteWrapper } from '@/settings/components/SettingsProtectedRouteWrapper';
import { SettingsSkeletonLoader } from '@/settings/components/SettingsSkeletonLoader';
import { SettingPublicDomain } from '@/settings/domains/components/SettingPublicDomain';
import { AppPath, SettingsPath } from 'twenty-shared/types';
import {
  getAppPath,
  getSettingsPath,
  isDefined,
  isValidUuid,
} from 'twenty-shared/utils';
import {
  FeatureFlagKey,
  PermissionFlagType,
} from '~/generated-metadata/graphql';

const SettingsGraphQLPlayground = lazy(() =>
  import('~/pages/settings/developers/playground/SettingsGraphQLPlayground').then(
    (module) => ({
      default: module.SettingsGraphQLPlayground,
    }),
  ),
);

const SettingsRestPlayground = lazy(() =>
  import('~/pages/settings/developers/playground/SettingsRestPlayground').then(
    (module) => ({
      default: module.SettingsRestPlayground,
    }),
  ),
);

// TODO: remove these legacy redirects after 2027-01-14.
const LEGACY_DEVELOPERS_SETTINGS_PATH_PREFIX = 'mcp-apis';

const LEGACY_DEVELOPERS_SETTINGS_PATHS = [
  { suffix: '', to: SettingsPath.Developers },
  { suffix: '/apis/new', to: SettingsPath.NewApiKey },
  { suffix: '/apis/:apiKeyId', to: SettingsPath.ApiKeyDetail },
] as const;

const LEGACY_WEBHOOKS_SETTINGS_PATHS = [
  'developers/webhooks',
  `${LEGACY_DEVELOPERS_SETTINGS_PATH_PREFIX}/webhooks`,
];

const LEGACY_LOGIC_FUNCTION_DETAIL_PATHS = [
  'functions/:logicFunctionId',
  'applications/:applicationId/logicFunctions/:logicFunctionId',
];

const LEGACY_TOOL_DETAIL_PATH = 'ai/tools/:toolIdentifier';

const LEGACY_MCP_SERVERS_SETTINGS_PATHS = [
  { path: 'ai/new-mcp-server', to: SettingsPath.NewMcpServer },
  { path: 'ai/mcp-servers/:mcpServerId', to: SettingsPath.McpServerDetail },
] as const;

const LEGACY_APPLICATION_REGISTRATION_DETAIL_PATH =
  'applications/registrations/:applicationRegistrationId';

type LegacySettingsPathRedirectProps = {
  to:
    | (typeof LEGACY_DEVELOPERS_SETTINGS_PATHS)[number]['to']
    | (typeof LEGACY_MCP_SERVERS_SETTINGS_PATHS)[number]['to']
    | SettingsPath.ApplicationRegistrationDetail
    | SettingsPath.ObjectNewFieldConfigure;
};

const getLegacySettingsPathRedirectPathname = (
  to: LegacySettingsPathRedirectProps['to'],
  params: Readonly<Params<string>>,
) => {
  switch (to) {
    case SettingsPath.ApiKeyDetail:
      return getSettingsPath(SettingsPath.ApiKeyDetail, {
        apiKeyId: params.apiKeyId ?? null,
      });
    case SettingsPath.McpServerDetail:
      return getSettingsPath(SettingsPath.McpServerDetail, {
        mcpServerId: params.mcpServerId ?? null,
      });
    case SettingsPath.ApplicationRegistrationDetail:
      return getSettingsPath(SettingsPath.ApplicationRegistrationDetail, {
        applicationRegistrationId: params.applicationRegistrationId ?? null,
      });
    case SettingsPath.ObjectNewFieldConfigure:
      return getSettingsPath(SettingsPath.ObjectNewFieldConfigure, {
        objectNamePlural: params.objectNamePlural ?? null,
      });
    case SettingsPath.Developers:
    case SettingsPath.NewApiKey:
    case SettingsPath.NewMcpServer:
      return getSettingsPath(to);
  }
};

function LegacySettingsPathRedirect({ to }: LegacySettingsPathRedirectProps) {
  const location = useLocation();
  const params = useParams();

  if (to === SettingsPath.Developers && location.hash === '#mcp') {
    return (
      <Navigate
        to={`${getSettingsPath(SettingsPath.AI)}${location.search}#${SETTINGS_AI_TABS.TABS_IDS.MCP}`}
        replace
      />
    );
  }

  const pathname = getLegacySettingsPathRedirectPathname(to, params);

  return (
    <Navigate to={`${pathname}${location.search}${location.hash}`} replace />
  );
}

function LegacyWebhooksTabRedirect() {
  const { hash } = useLocation();

  return hash === '#webhooks' ? (
    <Navigate to={AppPath.WebhookIndexPage} replace />
  ) : (
    <Outlet />
  );
}

function LegacyWebhookPathRedirect() {
  const { webhookId } = useParams();

  return (
    <Navigate
      to={
        isDefined(webhookId)
          ? getAppPath(AppPath.WebhookShowPage, { webhookId })
          : AppPath.WebhookIndexPage
      }
      replace
    />
  );
}

function LegacyToolPathRedirect() {
  const { toolIdentifier } = useParams();

  return (
    <Navigate
      to={
        isDefined(toolIdentifier) && isValidUuid(toolIdentifier)
          ? getAppPath(AppPath.LogicFunctionShowPage, {
              logicFunctionId: toolIdentifier,
            })
          : getSettingsPath(SettingsPath.AI)
      }
      replace
    />
  );
}

function LegacyLogicFunctionPathRedirect() {
  const location = useLocation();
  const { logicFunctionId = null } = useParams();
  const pathname = getAppPath(AppPath.LogicFunctionShowPage, {
    logicFunctionId,
  });

  return (
    <Navigate to={`${pathname}${location.search}${location.hash}`} replace />
  );
}

const SettingsAccountsConfiguration = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccountsConfiguration').then(
    (module) => ({
      default: module.SettingsAccountsConfiguration,
    }),
  ),
);

const SettingsNewAccount = lazy(() =>
  import('~/pages/settings/accounts/SettingsNewAccount').then((module) => ({
    default: module.SettingsNewAccount,
  })),
);

const SettingsNewObject = lazy(() =>
  import('~/pages/settings/data-model/SettingsNewObject').then((module) => ({
    default: module.SettingsNewObject,
  })),
);

const SettingsNewImapSmtpCaldavConnection = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccountsNewImapSmtpCaldavConnection').then(
    (module) => ({
      default: module.SettingsAccountsNewImapSmtpCaldavConnection,
    }),
  ),
);

const SettingsEditImapSmtpCaldavConnection = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccountsEditImapSmtpCaldavConnection').then(
    (module) => ({
      default: module.SettingsAccountsEditImapSmtpCaldavConnection,
    }),
  ),
);

const SettingsNewEmailGroupChannel = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccountsNewEmailGroupChannel').then(
    (module) => ({
      default: module.SettingsAccountsNewEmailGroupChannel,
    }),
  ),
);

const SettingsObjectDetailPage = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectDetailPage').then(
    (module) => ({
      default: module.SettingsObjectDetailPage,
    }),
  ),
);

const SettingsEventTypeDetail = lazy(() =>
  import('~/pages/settings/data-model/SettingsEventTypeDetail').then(
    (module) => ({
      default: module.SettingsEventTypeDetail,
    }),
  ),
);

const SettingsObjectOverview = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectOverview').then(
    (module) => ({
      default: module.SettingsObjectOverview,
    }),
  ),
);

const SettingsDevelopersApiKeyDetail = lazy(() =>
  import('~/pages/settings/developers/api-keys/SettingsDevelopersApiKeyDetail').then(
    (module) => ({
      default: module.SettingsDevelopersApiKeyDetail,
    }),
  ),
);

const SettingsDevelopersApiKeysNew = lazy(() =>
  import('~/pages/settings/developers/api-keys/SettingsDevelopersApiKeysNew').then(
    (module) => ({
      default: module.SettingsDevelopersApiKeysNew,
    }),
  ),
);

const SettingsGeneral = lazy(() =>
  import('~/pages/settings/general/SettingsGeneral').then((module) => ({
    default: module.SettingsGeneral,
  })),
);

const SettingsLegalDpa = lazy(() =>
  import('~/pages/settings/legal/SettingsLegalDpa').then((module) => ({
    default: module.SettingsLegalDpa,
  })),
);

const SettingsLegalDpaNew = lazy(() =>
  import('~/pages/settings/legal/SettingsLegalDpaNew').then((module) => ({
    default: module.SettingsLegalDpaNew,
  })),
);

const SettingsWorkspaceCommunications = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceCommunications').then(
    (module) => ({
      default: module.SettingsWorkspaceCommunications,
    }),
  ),
);

const SettingsWorkspaceCommunicationGroupChannelDetail = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceCommunicationGroupChannelDetail').then(
    (module) => ({
      default: module.SettingsWorkspaceCommunicationGroupChannelDetail,
    }),
  ),
);

const SettingsWorkspaceNewUnsubscribeTopic = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceNewUnsubscribeTopic').then(
    (module) => ({
      default: module.SettingsWorkspaceNewUnsubscribeTopic,
    }),
  ),
);

const SettingsWorkspaceUnsubscribeTopicDetail = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceUnsubscribeTopicDetail').then(
    (module) => ({
      default: module.SettingsWorkspaceUnsubscribeTopicDetail,
    }),
  ),
);

const SettingsWorkspaceUnsubscribe = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceUnsubscribe').then(
    (module) => ({
      default: module.SettingsWorkspaceUnsubscribe,
    }),
  ),
);

const SettingsWorkspaceBlocklist = lazy(() =>
  import('~/pages/settings/communications/SettingsWorkspaceBlocklist').then(
    (module) => ({
      default: module.SettingsWorkspaceBlocklist,
    }),
  ),
);

const SettingsSubdomainPage = lazy(() =>
  import('~/pages/settings/domains/SettingsSubdomainPage').then((module) => ({
    default: module.SettingsSubdomainPage,
  })),
);

const SettingsCustomDomainPage = lazy(() =>
  import('~/pages/settings/domains/SettingsCustomDomainPage').then(
    (module) => ({
      default: module.SettingsCustomDomainPage,
    }),
  ),
);

const SettingsDevelopers = lazy(() =>
  import('~/pages/settings/developers/SettingsDevelopers').then((module) => ({
    default: module.SettingsDevelopers,
  })),
);

const SettingsAI = lazy(() =>
  import('~/pages/settings/ai/SettingsAI').then((module) => ({
    default: module.SettingsAI,
  })),
);

const SettingsAiUsageUserDetail = lazy(() =>
  import('~/pages/settings/ai/SettingsAiUsageUserDetail').then((module) => ({
    default: module.SettingsAiUsageUserDetail,
  })),
);

const SettingsApplications = lazy(() =>
  import('~/pages/settings/applications/SettingsApplications').then(
    (module) => ({
      default: module.SettingsApplications,
    }),
  ),
);

const SettingsApplicationDetails = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationDetails').then(
    (module) => ({
      default: module.SettingsApplicationDetails,
    }),
  ),
);

const SettingsApplicationConnectWithApiKey = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationConnectWithApiKey').then(
    (module) => ({
      default: module.SettingsApplicationConnectWithApiKey,
    }),
  ),
);

const SettingsApplicationConnectionDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationConnectionDetail').then(
    (module) => ({
      default: module.SettingsApplicationConnectionDetail,
    }),
  ),
);

const SettingsApplicationFrontComponentDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationFrontComponentDetail').then(
    (module) => ({
      default: module.SettingsApplicationFrontComponentDetail,
    }),
  ),
);

const SettingsApplicationCommandMenuItemDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationCommandMenuItemDetail').then(
    (module) => ({
      default: module.SettingsApplicationCommandMenuItemDetail,
    }),
  ),
);

const SettingsApplicationTimelineActivityTypeDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationTimelineActivityTypeDetail').then(
    (module) => ({
      default: module.SettingsApplicationTimelineActivityTypeDetail,
    }),
  ),
);

const SettingsLayout = lazy(() =>
  import('~/pages/settings/layout/SettingsLayout').then((module) => ({
    default: module.SettingsLayout,
  })),
);

const SettingsLayoutViewDetail = lazy(() =>
  import('~/pages/settings/layout/SettingsLayoutViewDetail').then((module) => ({
    default: module.SettingsLayoutViewDetail,
  })),
);

const SettingsLayoutPageLayoutDetail = lazy(() =>
  import('~/pages/settings/layout/SettingsLayoutPageLayoutDetail').then(
    (module) => ({
      default: module.SettingsLayoutPageLayoutDetail,
    }),
  ),
);

const SettingsAdminApplicationRegistrationDetail = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminApplicationRegistrationDetail').then(
    (module) => ({
      default: module.SettingsAdminApplicationRegistrationDetail,
    }),
  ),
);

const SettingsAdminApplicationRegistrationMonitoring = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminApplicationRegistrationMonitoring').then(
    (module) => ({
      default: module.SettingsAdminApplicationRegistrationMonitoring,
    }),
  ),
);

const SettingsAvailableApplicationDetails = lazy(() =>
  import('~/pages/settings/applications/SettingsAvailableApplicationDetails').then(
    (module) => ({
      default: module.SettingsAvailableApplicationDetails,
    }),
  ),
);

const SettingsApplicationContent = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationContent').then(
    (module) => ({
      default: module.SettingsApplicationContent,
    }),
  ),
);

const SettingsAvailableApplicationResources = lazy(() =>
  import('~/pages/settings/applications/SettingsAvailableApplicationResources').then(
    (module) => ({
      default: module.SettingsAvailableApplicationResources,
    }),
  ),
);

const SettingsApplicationContentTypeDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationContentTypeDetail').then(
    (module) => ({
      default: module.SettingsApplicationContentTypeDetail,
    }),
  ),
);

const SettingsApplicationRegistrationDetails = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationRegistrationDetails').then(
    (module) => ({
      default: module.SettingsApplicationRegistrationDetails,
    }),
  ),
);

const SettingsApplicationRegistrationMonitoring = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationRegistrationMonitoring').then(
    (module) => ({
      default: module.SettingsApplicationRegistrationMonitoring,
    }),
  ),
);

const SettingsApplicationRegistrationPrice = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationRegistrationPrice').then(
    (module) => ({
      default: module.SettingsApplicationRegistrationPrice,
    }),
  ),
);

const SettingsSkillForm = lazy(() =>
  import('~/pages/settings/ai/SettingsSkillForm').then((module) => ({
    default: module.SettingsSkillForm,
  })),
);

const SettingsAiPrompts = lazy(() =>
  import('~/pages/settings/ai/SettingsAiPrompts').then((module) => ({
    default: module.SettingsAiPrompts,
  })),
);

const SettingsWorkspaceMembers = lazy(() =>
  import('~/pages/settings/members/SettingsWorkspaceMembers').then(
    (module) => ({
      default: module.SettingsWorkspaceMembers,
    }),
  ),
);

const SettingsWorkspaceMember = lazy(() =>
  import('~/pages/settings/members/SettingsWorkspaceMember').then((module) => ({
    default: module.SettingsWorkspaceMember,
  })),
);

const SettingsProfile = lazy(() =>
  import('~/pages/settings/profile/SettingsProfile').then((module) => ({
    default: module.SettingsProfile,
  })),
);

const SettingsTwoFactorAuthenticationMethod = lazy(() =>
  import('~/pages/settings/profile/SettingsTwoFactorAuthenticationMethod').then(
    (module) => ({
      default: module.SettingsTwoFactorAuthenticationMethod,
    }),
  ),
);

const SettingsExperience = lazy(() =>
  import('~/pages/settings/profile/appearance/components/SettingsExperience').then(
    (module) => ({
      default: module.SettingsExperience,
    }),
  ),
);

const SettingsAccounts = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccounts').then((module) => ({
    default: module.SettingsAccounts,
  })),
);

const SettingsAccountDetail = lazy(() =>
  import('~/pages/settings/accounts/SettingsAccountDetail').then((module) => ({
    default: module.SettingsAccountDetail,
  })),
);

const SettingsAppPreferencesApp = lazy(() =>
  import('~/pages/settings/accounts/SettingsAppPreferencesApp').then(
    (module) => ({
      default: module.SettingsAppPreferencesApp,
    }),
  ),
);

const SettingsBilling = lazy(() =>
  import('~/pages/settings/billing/SettingsBilling').then((module) => ({
    default: module.SettingsBilling,
  })),
);

const SettingsBillingPlans = lazy(() =>
  import('~/pages/settings/billing/SettingsBillingPlans').then((module) => ({
    default: module.SettingsBillingPlans,
  })),
);

const SettingsUsage = lazy(() =>
  import('~/pages/settings/billing/SettingsUsage').then((module) => ({
    default: module.SettingsUsage,
  })),
);

const SettingsBillingLimits = lazy(() =>
  import('~/pages/settings/billing/SettingsBillingLimits').then((module) => ({
    default: module.SettingsBillingLimits,
  })),
);

const SettingsBillingNewLimit = lazy(() =>
  import('~/pages/settings/billing/SettingsBillingNewLimit').then((module) => ({
    default: module.SettingsBillingNewLimit,
  })),
);

const SettingsPartner = lazy(() =>
  import('~/pages/settings/billing/SettingsPartner').then((module) => ({
    default: module.SettingsPartner,
  })),
);

const SettingsBillingLimitEdit = lazy(() =>
  import('~/pages/settings/billing/SettingsBillingLimitEdit').then(
    (module) => ({
      default: module.SettingsBillingLimitEdit,
    }),
  ),
);

const SettingsUsageUserDetail = lazy(() =>
  import('~/pages/settings/billing/SettingsUsageUserDetail').then((module) => ({
    default: module.SettingsUsageUserDetail,
  })),
);

const SettingsObjects = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjects').then((module) => ({
    default: module.SettingsObjects,
  })),
);

const SettingsApplicationsMcpServerNew = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationsMcpServerNew').then(
    (module) => ({
      default: module.SettingsApplicationsMcpServerNew,
    }),
  ),
);

const SettingsApplicationsMcpServerDetail = lazy(() =>
  import('~/pages/settings/applications/SettingsApplicationsMcpServerDetail').then(
    (module) => ({
      default: module.SettingsApplicationsMcpServerDetail,
    }),
  ),
);

const SettingsObjectNewFieldConfigure = lazy(() =>
  import('~/pages/settings/data-model/new-field/SettingsObjectNewFieldConfigure').then(
    (module) => ({
      default: module.SettingsObjectNewFieldConfigure,
    }),
  ),
);

const SettingsObjectNewIndex = lazy(() =>
  import('~/pages/settings/data-model/new-index/SettingsObjectNewIndex').then(
    (module) => ({
      default: module.SettingsObjectNewIndex,
    }),
  ),
);

const SettingsObjectValidationRuleNew = lazy(() =>
  import('~/pages/settings/data-model/validation-rules/SettingsObjectValidationRuleNew').then(
    (module) => ({
      default: module.SettingsObjectValidationRuleNew,
    }),
  ),
);

const SettingsObjectValidationRuleEdit = lazy(() =>
  import('~/pages/settings/data-model/validation-rules/SettingsObjectValidationRuleEdit').then(
    (module) => ({
      default: module.SettingsObjectValidationRuleEdit,
    }),
  ),
);

const SettingsObjectFieldEdit = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectFieldEdit').then(
    (module) => ({
      default: module.SettingsObjectFieldEdit,
    }),
  ),
);

const SettingsObjectSearch = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectSearch').then((module) => ({
    default: module.SettingsObjectSearch,
  })),
);

const SettingsObjectIndexes = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectIndexes').then(
    (module) => ({
      default: module.SettingsObjectIndexes,
    }),
  ),
);

const SettingsObjectTranslations = lazy(() =>
  import('~/pages/settings/data-model/SettingsObjectTranslations').then(
    (module) => ({
      default: module.SettingsObjectTranslations,
    }),
  ),
);

const SettingsSecuritySsoIdentifyProvider = lazy(() =>
  import('~/pages/settings/security/SettingsSecuritySsoIdentifyProvider').then(
    (module) => ({
      default: module.SettingsSecuritySsoIdentifyProvider,
    }),
  ),
);

const SettingsSecurityApprovedAccessDomain = lazy(() =>
  import('~/pages/settings/security/SettingsSecurityApprovedAccessDomain').then(
    (module) => ({
      default: module.SettingsSecurityApprovedAccessDomain,
    }),
  ),
);

const SettingsAdmin = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdmin').then((module) => ({
    default: module.SettingsAdmin,
  })),
);

const SettingsAdminIndicatorHealthStatus = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminIndicatorHealthStatus').then(
    (module) => ({
      default: module.SettingsAdminIndicatorHealthStatus,
    }),
  ),
);

const SettingsAdminInferredVersion = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminInferredVersion').then(
    (module) => ({
      default: module.SettingsAdminInferredVersion,
    }),
  ),
);

const SettingsAdminInstanceStatus = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminInstanceStatus').then(
    (module) => ({
      default: module.SettingsAdminInstanceStatus,
    }),
  ),
);

const SettingsAdminWorkspacesStatus = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminWorkspacesStatus').then(
    (module) => ({
      default: module.SettingsAdminWorkspacesStatus,
    }),
  ),
);

const SettingsAdminQueueDetail = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminQueueDetail').then(
    (module) => ({
      default: module.SettingsAdminQueueDetail,
    }),
  ),
);

const SettingsAdminConfigVariableDetails = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminConfigVariableDetails').then(
    (module) => ({
      default: module.SettingsAdminConfigVariableDetails,
    }),
  ),
);

const SettingsAdminNewAiProvider = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminNewAiProvider').then(
    (module) => ({
      default: module.SettingsAdminNewAiProvider,
    }),
  ),
);

const SettingsAdminAiProviderDetail = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminAiProviderDetail').then(
    (module) => ({
      default: module.SettingsAdminAiProviderDetail,
    }),
  ),
);

const SettingsAdminNewAiModel = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminNewAiModel').then(
    (module) => ({
      default: module.SettingsAdminNewAiModel,
    }),
  ),
);

const SettingsAdminUserDetail = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminUserDetail').then(
    (module) => ({
      default: module.SettingsAdminUserDetail,
    }),
  ),
);

const SettingsAdminWorkspaceDetail = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminWorkspaceDetail').then(
    (module) => ({
      default: module.SettingsAdminWorkspaceDetail,
    }),
  ),
);

const SettingsAdminWorkspaceChatThread = lazy(() =>
  import('~/pages/settings/admin-panel/SettingsAdminWorkspaceChatThread').then(
    (module) => ({
      default: module.SettingsAdminWorkspaceChatThread,
    }),
  ),
);

const SettingsCommunity = lazy(() =>
  import('~/pages/settings/community/SettingsCommunity').then((module) => ({
    default: module.SettingsCommunity,
  })),
);

const SettingsRoleCreate = lazy(() =>
  import('~/pages/settings/members/roles/SettingsRoleCreate').then(
    (module) => ({
      default: module.SettingsRoleCreate,
    }),
  ),
);

const SettingsRoleEdit = lazy(() =>
  import('~/pages/settings/members/roles/SettingsRoleEdit').then((module) => ({
    default: module.SettingsRoleEdit,
  })),
);

const SettingsRoleRule = lazy(() =>
  import('~/pages/settings/members/roles/SettingsRoleRule').then((module) => ({
    default: module.SettingsRoleRule,
  })),
);

const SettingsRoleApplication = lazy(() =>
  import('~/pages/settings/members/roles/SettingsRoleApplication').then(
    (module) => ({
      default: module.SettingsRoleApplication,
    }),
  ),
);

type CreateSettingsRouteObjectsArgs = {
  isAdminPageEnabled?: boolean;
};

type SettingsRouteHandle = WorkspaceRouteHandle;

const MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE: SettingsRouteHandle = {
  workspaceSurfaces: ['main', 'side-panel'],
};

const EXPANDABLE_SETTINGS_ROUTE_HANDLE: SettingsRouteHandle = {
  ...MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE,
  isLocationExpandableFromSidePanel: true,
};

const MEMBERS_LIST_SETTINGS_ROUTE_HANDLE: SettingsRouteHandle = {
  ...MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE,
  isLocationExpandableFromSidePanel: ({ location }) => {
    const hash =
      typeof location === 'string'
        ? (parsePath(location).hash ?? '')
        : (location.hash ?? '');

    return hash === '' || hash === '#team' || hash === '#roles';
  },
};

const createSettingsRouteElements = ({
  isAdminPageEnabled,
}: CreateSettingsRouteObjectsArgs) => (
  <>
    {LEGACY_LOGIC_FUNCTION_DETAIL_PATHS.map((path) => (
      <Route
        key={path}
        path={path}
        element={<LegacyLogicFunctionPathRedirect />}
      />
    ))}
    <Route
      path={LEGACY_TOOL_DETAIL_PATH}
      element={<LegacyToolPathRedirect />}
    />
    <Route path={SettingsPath.ProfilePage} element={<SettingsProfile />} />
    <Route
      path={SettingsPath.TwoFactorAuthenticationStrategyConfig}
      element={<SettingsTwoFactorAuthenticationMethod />}
    />
    <Route path={SettingsPath.Experience} element={<SettingsExperience />} />
    {/* Reached from both the Applications and Accounts settings; the mutation checks the caller per provider scope */}
    <Route
      path={SettingsPath.ApplicationConnectWithApiKey}
      element={<SettingsApplicationConnectWithApiKey />}
    />
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.CONNECTED_ACCOUNTS}
        />
      }
    >
      {Object.keys(APP_PREFERENCES_PATH_BY_LEGACY_ACCOUNTS_PATH).map(
        (legacyAccountsPath) => (
          <Route
            key={legacyAccountsPath}
            path={legacyAccountsPath}
            element={<SettingsLegacyAccountsRedirect />}
          />
        ),
      )}
      <Route
        path={SettingsPath.AppPreferences}
        element={<SettingsAccounts />}
      />
      <Route
        path={SettingsPath.AppPreferencesApp}
        element={<SettingsAppPreferencesApp />}
      />
      <Route
        path={SettingsPath.AppPreferencesAccountDetail}
        element={<SettingsAccountDetail />}
      />
      <Route
        path={SettingsPath.AppPreferencesNewAccount}
        element={<SettingsNewAccount />}
      />
      <Route
        path={SettingsPath.AppPreferencesAccountConfiguration}
        element={<SettingsAccountsConfiguration />}
      />
      <Route
        path={SettingsPath.AppPreferencesNewImapSmtpCaldavConnection}
        element={<SettingsNewImapSmtpCaldavConnection />}
      />
      <Route
        path={SettingsPath.AppPreferencesEditImapSmtpCaldavConnection}
        element={<SettingsEditImapSmtpCaldavConnection />}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.WORKSPACE}
        />
      }
    >
      <Route path={SettingsPath.General} element={<SettingsGeneral />} />
      <Route
        path={SettingsPath.WorkspaceCommunications}
        element={<SettingsWorkspaceCommunications />}
      />
      <Route
        path={SettingsPath.NewEmailGroupChannel}
        element={<SettingsNewEmailGroupChannel />}
      />
      <Route
        path={SettingsPath.EmailGroupChannelDetail}
        element={<SettingsWorkspaceCommunicationGroupChannelDetail />}
      />
      <Route
        path={SettingsPath.NewUnsubscribeTopic}
        element={<SettingsWorkspaceNewUnsubscribeTopic />}
      />
      <Route
        path={SettingsPath.UnsubscribeTopicDetail}
        element={<SettingsWorkspaceUnsubscribeTopicDetail />}
      />
      <Route
        path={SettingsPath.Unsubscribe}
        element={<SettingsWorkspaceUnsubscribe />}
      />
      <Route
        path={SettingsPath.WorkspaceBlocklist}
        element={<SettingsWorkspaceBlocklist />}
      />
      <Route path={SettingsPath.Usage} element={<SettingsUsage />} />
      <Route
        path={SettingsPath.UsageUserDetail}
        element={<SettingsUsageUserDetail />}
      />
      <Route
        path={SettingsPath.BillingLimits}
        element={<SettingsBillingLimits />}
      />
      <Route
        path={SettingsPath.BillingNewLimit}
        element={<SettingsBillingNewLimit />}
      />
      <Route
        path={SettingsPath.BillingLimitEdit}
        element={<SettingsBillingLimitEdit />}
      />
      <Route path={SettingsPath.Partner} element={<SettingsPartner />} />
      <Route
        path={SettingsPath.Subdomain}
        element={<SettingsSubdomainPage />}
      />
      <Route
        path={SettingsPath.CustomDomain}
        element={<SettingsCustomDomainPage />}
      />
      <Route
        path={SettingsPath.ApplicationPublicDomainNew}
        element={<SettingPublicDomain />}
      />
      <Route
        path={SettingsPath.ApplicationPublicDomainDetail}
        element={<SettingPublicDomain />}
      />
      <Route path={SettingsPath.LegalDpa} element={<SettingsLegalDpa />} />
      <Route
        path={SettingsPath.LegalDpaNew}
        element={<SettingsLegalDpaNew />}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.BILLING}
        />
      }
    >
      <Route path={SettingsPath.Billing} element={<SettingsBilling />} />
      <Route
        path={SettingsPath.BillingPlans}
        element={<SettingsBillingPlans />}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.AI_SETTINGS}
        />
      }
    >
      <Route path={SettingsPath.AI} element={<SettingsAI />} />
      <Route path={SettingsPath.AiPrompts} element={<SettingsAiPrompts />} />
      <Route
        path={SettingsPath.AiNewSkill}
        element={<SettingsSkillForm mode="create" />}
      />
      <Route
        path={SettingsPath.AiSkillDetail}
        element={<SettingsSkillForm mode="edit" />}
      />
      <Route
        path={SettingsPath.AiUsageUserDetail}
        element={<SettingsAiUsageUserDetail />}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.NAVIGATION_UPDATE}
        />
      }
    >
      <Route
        element={
          <SettingsProtectedRouteWrapper
            settingsPermission={PermissionFlagType.RECORD_LAYOUT_UPDATE}
          />
        }
      >
        <Route path={SettingsPath.Layout} element={<SettingsLayout />} />
      </Route>
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.WORKSPACE_MEMBERS}
        />
      }
    >
      <Route
        path={SettingsPath.WorkspaceMembersPage}
        element={<SettingsWorkspaceMembers />}
        handle={MEMBERS_LIST_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.WorkspaceMemberPage}
        element={<SettingsWorkspaceMember />}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.DATA_MODEL}
          requiredFeatureFlag={FeatureFlagKey.IS_EVENT_TYPES_ENABLED}
        />
      }
    >
      <Route
        path={SettingsPath.EventTypeDetail}
        element={<SettingsEventTypeDetail />}
        handle={EXPANDABLE_SETTINGS_ROUTE_HANDLE}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.DATA_MODEL}
        />
      }
    >
      <Route
        path={SettingsPath.Objects}
        element={<SettingsObjects />}
        handle={EXPANDABLE_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectOverview}
        element={<SettingsObjectOverview />}
        handle={EXPANDABLE_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectDetail}
        element={<SettingsObjectDetailPage />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.NewObject}
        element={<SettingsNewObject />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectNewFieldSelect}
        element={
          <LegacySettingsPathRedirect
            to={SettingsPath.ObjectNewFieldConfigure}
          />
        }
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectNewFieldConfigure}
        element={<SettingsObjectNewFieldConfigure />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectNewIndex}
        element={<SettingsObjectNewIndex />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectValidationRuleNew}
        element={<SettingsObjectValidationRuleNew />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectValidationRuleEdit}
        element={<SettingsObjectValidationRuleEdit />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectFieldEdit}
        element={<SettingsObjectFieldEdit />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectTranslations}
        element={<SettingsObjectTranslations />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectSearch}
        element={<SettingsObjectSearch />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectIndexes}
        element={<SettingsObjectIndexes />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.ObjectFieldTranslations}
        element={<SettingsObjectTranslations />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.ROLES}
        />
      }
    >
      <Route
        path={SettingsPath.Roles}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
        element={
          <Navigate
            to={`/settings/${SettingsPath.WorkspaceMembersPage}#roles`}
            replace
          />
        }
      />
      <Route
        path={SettingsPath.RoleDetail}
        element={<SettingsRoleEdit />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.RoleCreate}
        element={<SettingsRoleCreate />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.RoleRule}
        element={<SettingsRoleRule />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
      <Route
        path={SettingsPath.RoleApplication}
        element={<SettingsRoleApplication />}
        handle={MAIN_AND_SIDE_PANEL_SETTINGS_ROUTE_HANDLE}
      />
    </Route>
    {LEGACY_WEBHOOKS_SETTINGS_PATHS.map((path) => (
      <Fragment key={path}>
        <Route
          path={`${path}/new`}
          element={<Navigate to={AppPath.WebhookNewPage} replace />}
        />
        <Route
          path={`${path}/:webhookId`}
          element={<LegacyWebhookPathRedirect />}
        />
      </Fragment>
    ))}
    <Route element={<LegacyWebhooksTabRedirect />}>
      <Route
        element={
          <SettingsProtectedRouteWrapper
            settingsPermission={PermissionFlagType.API_KEYS_AND_WEBHOOKS}
          />
        }
      >
        {LEGACY_DEVELOPERS_SETTINGS_PATHS.map(({ suffix, to }) => (
          <Route
            key={suffix}
            path={`${LEGACY_DEVELOPERS_SETTINGS_PATH_PREFIX}${suffix}`}
            element={<LegacySettingsPathRedirect to={to} />}
          />
        ))}
        <Route
          path={SettingsPath.Developers}
          element={<SettingsDevelopers />}
        />
        <Route
          path={SettingsPath.ApplicationRegistrationDetail}
          element={<SettingsApplicationRegistrationDetails />}
        />
        <Route
          path={SettingsPath.ApplicationRegistrationMonitoring}
          element={<SettingsApplicationRegistrationMonitoring />}
        />
        <Route
          path={SettingsPath.ApplicationRegistrationNewPrice}
          element={<SettingsApplicationRegistrationPrice />}
        />
        <Route
          path={SettingsPath.ApplicationRegistrationPriceDetail}
          element={<SettingsApplicationRegistrationPrice />}
        />
        <Route
          path={LEGACY_APPLICATION_REGISTRATION_DETAIL_PATH}
          element={
            <LegacySettingsPathRedirect
              to={SettingsPath.ApplicationRegistrationDetail}
            />
          }
        />
        <Route
          path={`${SettingsPath.GraphQLPlayground}`}
          element={<SettingsGraphQLPlayground />}
        />
        <Route
          path={`${SettingsPath.RestPlayground}/*`}
          element={<SettingsRestPlayground />}
        />
        <Route
          path={SettingsPath.NewApiKey}
          element={<SettingsDevelopersApiKeysNew />}
        />
        <Route
          path={SettingsPath.ApiKeyDetail}
          element={<SettingsDevelopersApiKeyDetail />}
        />
      </Route>
    </Route>
    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.APPLICATIONS}
          requiredFeatureFlag={FeatureFlagKey.IS_MCP_SERVERS_ENABLED}
        />
      }
    >
      <Route
        element={
          <SettingsProtectedRouteWrapper
            settingsPermission={PermissionFlagType.API_KEYS_AND_WEBHOOKS}
          />
        }
      >
        <Route
          path={SettingsPath.NewMcpServer}
          element={<SettingsApplicationsMcpServerNew />}
        />
        <Route
          path={SettingsPath.McpServerDetail}
          element={<SettingsApplicationsMcpServerDetail />}
        />
        {LEGACY_MCP_SERVERS_SETTINGS_PATHS.map(({ path, to }) => (
          <Route
            key={path}
            path={path}
            element={<LegacySettingsPathRedirect to={to} />}
          />
        ))}
      </Route>
    </Route>

    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.APPLICATIONS}
        />
      }
    >
      <Route
        path={SettingsPath.Applications}
        element={<SettingsApplications />}
      />
      <Route
        path={SettingsPath.ApplicationDetail}
        element={<SettingsApplicationDetails />}
      />
      <Route
        path={SettingsPath.ApplicationConnectionDetail}
        element={<SettingsApplicationConnectionDetail />}
      />
      <Route
        path={SettingsPath.AvailableApplicationDetail}
        element={<SettingsAvailableApplicationDetails />}
      />
      <Route
        path={SettingsPath.ApplicationContent}
        element={<SettingsApplicationContent />}
      />
      <Route
        path={SettingsPath.ApplicationContentTypeDetail}
        element={<SettingsApplicationContentTypeDetail />}
      />
      <Route
        path={SettingsPath.AvailableApplicationResources}
        element={<SettingsAvailableApplicationResources />}
      />
      <Route
        path={SettingsPath.AvailableApplicationContent}
        element={<SettingsApplicationContent />}
      />
      <Route
        path={SettingsPath.AvailableApplicationContentTypeDetail}
        element={<SettingsApplicationContentTypeDetail />}
      />
      <Route
        path={SettingsPath.ApplicationFrontComponentDetail}
        element={<SettingsApplicationFrontComponentDetail />}
      />
      <Route
        path={SettingsPath.ApplicationCommandMenuItemDetail}
        element={<SettingsApplicationCommandMenuItemDetail />}
      />
      <Route
        path={SettingsPath.ApplicationTimelineActivityTypeDetail}
        element={<SettingsApplicationTimelineActivityTypeDetail />}
      />
      <Route
        path={SettingsPath.ApplicationViewDetail}
        element={<SettingsLayoutViewDetail />}
      />
      <Route
        path={SettingsPath.ApplicationPageLayoutDetail}
        element={<SettingsLayoutPageLayoutDetail />}
      />
    </Route>

    <Route
      path="security"
      element={<Navigate to={getSettingsPath(SettingsPath.Security)} replace />}
    />

    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.SECURITY}
        />
      }
    >
      <Route
        path={SettingsPath.NewSsoIdentityProvider}
        element={<SettingsSecuritySsoIdentifyProvider />}
      />
      <Route
        path={SettingsPath.NewApprovedAccessDomain}
        element={<SettingsSecurityApprovedAccessDomain />}
      />
    </Route>

    {isAdminPageEnabled && (
      <>
        <Route path={SettingsPath.AdminPanel} element={<SettingsAdmin />} />
        <Route
          path={SettingsPath.Enterprise}
          element={
            <Navigate
              to={getSettingsPath(SettingsPath.AdminPanelOrganization)}
              replace
            />
          }
        />
        <Route
          path={SettingsPath.AdminPanelInferredVersion}
          element={<SettingsAdminInferredVersion />}
        />
        <Route
          path={SettingsPath.AdminPanelInstanceStatus}
          element={<SettingsAdminInstanceStatus />}
        />
        <Route
          path={SettingsPath.AdminPanelWorkspacesStatus}
          element={<SettingsAdminWorkspacesStatus />}
        />
        <Route
          path={SettingsPath.AdminPanelIndicatorHealthStatus}
          element={<SettingsAdminIndicatorHealthStatus />}
        />
        <Route
          path={SettingsPath.AdminPanelQueueDetail}
          element={<SettingsAdminQueueDetail />}
        />

        <Route
          path={SettingsPath.AdminPanelConfigVariableDetails}
          element={<SettingsAdminConfigVariableDetails />}
        />
        <Route
          path={SettingsPath.AdminPanelNewAiProvider}
          element={<SettingsAdminNewAiProvider />}
        />
        <Route
          path={SettingsPath.AdminPanelNewAiModel}
          element={<SettingsAdminNewAiModel />}
        />
        <Route
          path={SettingsPath.AdminPanelAiProviderDetail}
          element={<SettingsAdminAiProviderDetail />}
        />
        <Route
          path={SettingsPath.AdminPanelUserDetail}
          element={<SettingsAdminUserDetail />}
        />
        <Route
          path={SettingsPath.AdminPanelWorkspaceDetail}
          element={<SettingsAdminWorkspaceDetail />}
        />
        <Route
          path={SettingsPath.AdminPanelApplicationRegistrationDetail}
          element={<SettingsAdminApplicationRegistrationDetail />}
        />
        <Route
          path={SettingsPath.AdminPanelApplicationRegistrationMonitoring}
          element={<SettingsAdminApplicationRegistrationMonitoring />}
        />
        <Route
          path={SettingsPath.AdminPanelWorkspaceChatThread}
          element={<SettingsAdminWorkspaceChatThread />}
        />
      </>
    )}

    <Route
      element={
        <SettingsProtectedRouteWrapper
          settingsPermission={PermissionFlagType.WORKSPACE}
        />
      }
    >
      <Route path={SettingsPath.Community} element={<SettingsCommunity />} />
    </Route>
  </>
);

const removeGeneratedRouteIds = (
  routeObjects: WorkspaceRouteObject[],
): WorkspaceRouteObject[] =>
  routeObjects.map(({ id: _generatedId, children, ...routeObject }) => ({
    ...routeObject,
    children: children && removeGeneratedRouteIds(children),
  }));

export const createSettingsRouteObjects = (
  args: CreateSettingsRouteObjectsArgs,
): WorkspaceRouteObject[] =>
  removeGeneratedRouteIds(
    createRoutesFromElements(
      createSettingsRouteElements(args),
    ) as WorkspaceRouteObject[],
  );

export const SettingsRouteOutlet = () => (
  <Suspense fallback={<SettingsSkeletonLoader />}>
    <Outlet />
  </Suspense>
);
