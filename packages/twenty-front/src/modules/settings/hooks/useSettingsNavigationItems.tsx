import { type SettingsPath } from 'twenty-shared/types';

import { useAuth } from '@/auth/hooks/useAuth';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { billingState } from '@/client-config/states/billingState';
import { useCanCustomizeLayout } from '@/layout-customization/hooks/useCanCustomizeLayout';
import { SETTINGS_BILLING_PAGE } from '@/settings/billing/constants/SettingsBillingPage';
import { SETTINGS_DATA_MODEL_PAGE } from '@/settings/data-model/constants/SettingsDataModelPage';
import { SETTINGS_DEVELOPERS_PAGE } from '@/settings/developers/constants/SettingsDevelopersPage';
import { SETTINGS_EXPERIENCE_PAGE } from '@/settings/experience/constants/SettingsExperiencePage';
import { supportChatState } from '@/client-config/states/supportChatState';
import { SETTINGS_ADMIN_PAGE } from '@/settings/admin-panel/constants/SettingsAdminPage';
import { SETTINGS_AI_PAGE } from '@/settings/ai/constants/SettingsAiPage';
import { SETTINGS_APP_PREFERENCES_PAGE } from '@/settings/app-preferences/constants/SettingsAppPreferencesPage';
import { SETTINGS_APPLICATIONS_PAGE } from '@/settings/applications/constants/SettingsApplicationsPage';
import { SETTINGS_COMMUNITY_PAGE } from '@/settings/community/constants/SettingsCommunityPage';
import { SETTINGS_LAYOUT_PAGE } from '@/settings/layout/constants/SettingsLayoutPage';
import { SETTINGS_MEMBERS_PAGE } from '@/settings/members/constants/SettingsMembersPage';
import { SETTINGS_PROFILE_PAGE } from '@/settings/profile/constants/SettingsProfilePage';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { SETTINGS_COMMUNICATION_PAGE } from '@/settings/workspace/constants/SettingsCommunicationPage';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { getDocumentationUrl } from '@/support/utils/getDocumentationUrl';
import { type NavigationDrawerItemModifier } from '@/ui/navigation/navigation-drawer/types/NavigationDrawerItemModifier';
import { type NavigationDrawerItemIndentationLevel } from '@/ui/navigation/navigation-drawer/types/NavigationDrawerItemIndentationLevel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isNonEmptyString } from '@sniptt/guards';
import {
  type IconComponent,
  IconDoorEnter,
  IconHelpCircle,
  IconMessage,
} from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { openUrlInNewTab } from '~/utils/openUrlInNewTab';
import { useLingui } from '@lingui/react/macro';

export type SettingsNavigationSection = {
  label: string;
  items: SettingsNavigationItem[];
};

export type SettingsNavigationItem = {
  label: string;
  path?: SettingsPath;
  onClick?: () => void;
  Icon: IconComponent;
  indentationLevel?: NavigationDrawerItemIndentationLevel;
  matchSubPages?: boolean;
  isHidden?: boolean;
  subItems?: SettingsNavigationItem[];
  modifier?: NavigationDrawerItemModifier;
};

const useSettingsNavigationItems = (): SettingsNavigationSection[] => {
  const { t } = useLingui();
  const billing = useAtomStateValue(billingState);
  const { signOut } = useAuth();
  const supportChat = useAtomStateValue(supportChatState);
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const isBillingEnabled = billing?.isBillingEnabled ?? false;
  const currentUser = useAtomStateValue(currentUserState);
  const isAdminEnabled =
    (currentUser?.canImpersonate || currentUser?.canAccessFullAdminPanel) ??
    false;
  const isSupportChatConfigured =
    supportChat?.supportDriver === 'FRONT' &&
    isNonEmptyString(supportChat.supportFrontChatId);

  const permissionFlagMap = useAtomStateValue(permissionFlagMapSelector);
  const canCustomizeLayout = useCanCustomizeLayout();

  return [
    {
      label: t`User`,
      items: [
        {
          label: t(SETTINGS_PROFILE_PAGE.label),
          path: SETTINGS_PROFILE_PAGE.path,
          Icon: SETTINGS_PROFILE_PAGE.Icon,
        },
        {
          label: t(SETTINGS_EXPERIENCE_PAGE.label),
          path: SETTINGS_EXPERIENCE_PAGE.path,
          Icon: SETTINGS_EXPERIENCE_PAGE.Icon,
        },
        {
          label: t(SETTINGS_APP_PREFERENCES_PAGE.label),
          path: SETTINGS_APP_PREFERENCES_PAGE.path,
          Icon: SETTINGS_APP_PREFERENCES_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.CONNECTED_ACCOUNTS],
        },
      ],
    },
    {
      label: t`Workspace`,
      items: [
        {
          label: t(SETTINGS_GENERAL_PAGE.label),
          path: SETTINGS_GENERAL_PAGE.path,
          Icon: SETTINGS_GENERAL_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.WORKSPACE],
        },
        {
          label: t(SETTINGS_DATA_MODEL_PAGE.label),
          path: SETTINGS_DATA_MODEL_PAGE.path,
          Icon: SETTINGS_DATA_MODEL_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.DATA_MODEL],
        },
        {
          label: t(SETTINGS_LAYOUT_PAGE.label),
          path: SETTINGS_LAYOUT_PAGE.path,
          Icon: SETTINGS_LAYOUT_PAGE.Icon,
          isHidden: !canCustomizeLayout,
        },
        {
          label: t(SETTINGS_MEMBERS_PAGE.label),
          path: SETTINGS_MEMBERS_PAGE.path,
          Icon: SETTINGS_MEMBERS_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.WORKSPACE_MEMBERS],
        },
        {
          label: t(SETTINGS_BILLING_PAGE.label),
          path: SETTINGS_BILLING_PAGE.path,
          Icon: SETTINGS_BILLING_PAGE.Icon,
          isHidden:
            !isBillingEnabled || !permissionFlagMap[PermissionFlagType.BILLING],
        },
        {
          label: t(SETTINGS_DEVELOPERS_PAGE.label),
          path: SETTINGS_DEVELOPERS_PAGE.path,
          Icon: SETTINGS_DEVELOPERS_PAGE.Icon,
          isHidden:
            !permissionFlagMap[PermissionFlagType.API_KEYS_AND_WEBHOOKS],
        },
        // TODO: Re-enable when integrations page is ready
        // {
        //   label: t`Integrations`,
        //   path: SettingsPath.Integrations,
        //   Icon: IconApps,
        //   isHidden: !permissionFlagMap[PermissionFlagType.API_KEYS_AND_WEBHOOKS],
        // },
        {
          label: t(SETTINGS_APPLICATIONS_PAGE.label),
          path: SETTINGS_APPLICATIONS_PAGE.path,
          Icon: SETTINGS_APPLICATIONS_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.APPLICATIONS],
        },
        {
          label: t(SETTINGS_AI_PAGE.label),
          path: SETTINGS_AI_PAGE.path,
          Icon: SETTINGS_AI_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.AI_SETTINGS],
        },
        {
          label: t(SETTINGS_COMMUNICATION_PAGE.label),
          path: SETTINGS_COMMUNICATION_PAGE.path,
          Icon: SETTINGS_COMMUNICATION_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.WORKSPACE],
        },
      ],
    },
    {
      label: t`Other`,
      items: [
        {
          label: t(SETTINGS_ADMIN_PAGE.label),
          path: SETTINGS_ADMIN_PAGE.path,
          Icon: SETTINGS_ADMIN_PAGE.Icon,
          isHidden: !isAdminEnabled,
        },
        {
          label: t(SETTINGS_COMMUNITY_PAGE.label),
          path: SETTINGS_COMMUNITY_PAGE.path,
          Icon: SETTINGS_COMMUNITY_PAGE.Icon,
          isHidden: !permissionFlagMap[PermissionFlagType.WORKSPACE],
        },
        {
          label: t`Support`,
          onClick: () => window.FrontChat?.('show'),
          Icon: IconMessage,
          isHidden: !isSupportChatConfigured,
        },
        {
          label: t`Documentation`,
          onClick: () =>
            openUrlInNewTab(
              getDocumentationUrl({ locale: currentWorkspaceMember?.locale }),
            ),
          Icon: IconHelpCircle,
        },
        {
          label: t`Logout`,
          onClick: signOut,
          Icon: IconDoorEnter,
          matchSubPages: false,
        },
      ],
    },
  ];
};

export { useSettingsNavigationItems };
