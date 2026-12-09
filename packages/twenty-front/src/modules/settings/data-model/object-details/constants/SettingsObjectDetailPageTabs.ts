import { msg } from '@lingui/core/macro';
import { IconAppWindow, IconListDetails, IconSettings } from 'twenty-ui/icon';

import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { SETTINGS_OBJECT_DETAIL_TABS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabs';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const SETTINGS_OBJECT_DETAIL_PAGE_TABS = {
  [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.FIELDS]: {
    label: msg`Fields`,
    Icon: IconListDetails,
    sections: {
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS]: {
        label: msg`Relations`,
      },
    },
  },
  [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.SETTINGS]: {
    label: msg`Settings`,
    Icon: IconSettings,
    sections: {
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.ABOUT]: {
        label: msg`About`,
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.OPTIONS]: {
        label: msg`Options`,
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS]: {
        label: msg`Related records`,
        requiredAccess: { permissionFlag: PermissionFlagType.ROLES },
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES]: {
        label: msg`Validation rules`,
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.ADVANCED]: {
        label: msg`Advanced`,
        keywords: [
          msg`Edit translations`,
          msg`Configure search`,
          msg`Manage indexes`,
        ],
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.DANGER_ZONE]: {
        label: msg`Danger zone`,
        keywords: [msg`Deactivate object`],
      },
    },
  },
  [SETTINGS_OBJECT_DETAIL_TABS.TABS_IDS.LAYOUT]: {
    label: msg`Layout`,
    Icon: IconAppWindow,
    sections: {
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RECORD_PAGE]: {
        label: msg`Record page`,
        keywords: [msg`Customize record page`],
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.NAVIGATION]: {
        label: msg`Navigation`,
      },
      [SETTINGS_OBJECT_DETAIL_SECTION_IDS.RESET]: {
        label: msg`Reset`,
      },
    },
  },
} as const satisfies Record<string, SettingsTabDefinition>;
