import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useAuth } from '@/auth/hooks/useAuth';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { billingState } from '@/client-config/states/billingState';
import { supportChatState } from '@/client-config/states/supportChatState';
import { SETTINGS_PAGE_DEFINITIONS } from '@/settings/constants/SettingsPageDefinitions';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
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
  IconServer,
  IconUsers,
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

  const getSettingsPageItem = ({
    settingsPage: { label, path, Icon, requiredPermissionFlag },
    isHiddenAtRuntime = false,
  }: {
    settingsPage: SettingsPageDefinition;
    isHiddenAtRuntime?: boolean;
  }): SettingsNavigationItem => ({
    label: t(label),
    path,
    Icon,
    isHidden:
      isHiddenAtRuntime ||
      (isDefined(requiredPermissionFlag) &&
        !permissionFlagMap[requiredPermissionFlag]),
  });

  return [
    {
      label: t`User`,
      items: [
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.profile,
        }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.experience,
        }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.appPreferences,
        }),
      ],
    },
    {
      label: t`Workspace`,
      items: [
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.general,
        }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.dataModel,
        }),
        getSettingsPageItem({ settingsPage: SETTINGS_PAGE_DEFINITIONS.layout }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.members,
        }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.billing,
          isHiddenAtRuntime: !isBillingEnabled,
        }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.developers,
        }),
        // TODO: Re-enable when integrations page is ready
        // {
        //   label: t`Integrations`,
        //   path: SettingsPath.Integrations,
        //   Icon: IconApps,
        //   isHidden: !permissionFlagMap[PermissionFlagType.API_KEYS_AND_WEBHOOKS],
        // },
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.applications,
        }),
        getSettingsPageItem({ settingsPage: SETTINGS_PAGE_DEFINITIONS.ai }),
        getSettingsPageItem({
          settingsPage: SETTINGS_PAGE_DEFINITIONS.communication,
        }),
      ],
    },
    {
      label: t`Other`,
      items: [
        {
          label: t`Admin Panel`,
          path: SettingsPath.AdminPanel,
          Icon: IconServer,
          isHidden: !isAdminEnabled,
        },
        {
          label: t`Community`,
          path: SettingsPath.Community,
          Icon: IconUsers,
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
