import { SETTINGS_OBJECT_DETAIL_SECTION_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailSectionIds';
import { isObjectLayoutTabHidden } from '@/settings/data-model/object-details/utils/isObjectLayoutTabHidden';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { msg } from '@lingui/core/macro';
import { IconAppWindow, IconListDetails, IconSettings } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { SETTINGS_OBJECT_DETAIL_TAB_IDS } from '@/settings/data-model/object-details/constants/SettingsObjectDetailTabIds';

export const SETTINGS_OBJECT_DETAIL_TABS = {
  COMPONENT_INSTANCE_ID: 'setting-object-details-tab-list',
  TABS_IDS: SETTINGS_OBJECT_DETAIL_TAB_IDS,
  TABS: [
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.FIELDS,
      title: msg`Fields`,
      Icon: IconListDetails,
      sections: [
        {
          id: SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATIONS,
          title: msg`Relations`,
        },
      ],
    },
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.SETTINGS,
      title: msg`Settings`,
      Icon: IconSettings,
      sections: [
        {
          id: SETTINGS_OBJECT_DETAIL_SECTION_IDS.RELATED_RECORDS,
          title: msg`Related records`,
          settingsPermission: PermissionFlagType.ROLES,
        },
        {
          id: SETTINGS_OBJECT_DETAIL_SECTION_IDS.VALIDATION_RULES,
          title: msg`Validation rules`,
        },
      ],
    },
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.LAYOUT,
      title: msg`Layout`,
      Icon: IconAppWindow,
      isHiddenForObject: isObjectLayoutTabHidden,
    },
  ] satisfies SettingsTabDefinition[],
};
