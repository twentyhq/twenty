import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconLock, IconUserPlus, IconUsers } from 'twenty-ui/icon';

import { SETTINGS_MEMBERS_SECTION_IDS } from '@/settings/members/constants/SettingsMembersSectionIds';
import { SETTINGS_MEMBERS_TABS } from '@/settings/members/constants/SettingsMembersTabs';
import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const SETTINGS_MEMBERS_PAGE = {
  path: SettingsPath.WorkspaceMembersPage,
  label: msg`Members`,
  Icon: IconUsers,
  tabs: {
    [SETTINGS_MEMBERS_TABS.TABS_IDS.TEAM]: {
      label: msg`Team`,
      Icon: IconUsers,
      sections: {
        [SETTINGS_MEMBERS_SECTION_IDS.MANAGE_MEMBERS]: {
          label: msg`Manage Members`,
        },
      },
    },
    [SETTINGS_MEMBERS_TABS.TABS_IDS.INVITE]: {
      label: msg`Invite`,
      Icon: IconUserPlus,
      sections: {
        [SETTINGS_MEMBERS_SECTION_IDS.INVITE_BY_EMAIL]: {
          label: msg`Invite by email`,
          keywords: [msg`Invitations`],
        },
        [SETTINGS_MEMBERS_SECTION_IDS.APPROVED_DOMAINS]: {
          label: msg`Approved Domains`,
        },
      },
    },
    [SETTINGS_MEMBERS_TABS.TABS_IDS.ROLES]: {
      label: msg`Roles`,
      Icon: IconLock,
      requiredAccess: { permissionFlag: PermissionFlagType.ROLES },
    },
  },
} as const satisfies SettingsPageDefinition;
