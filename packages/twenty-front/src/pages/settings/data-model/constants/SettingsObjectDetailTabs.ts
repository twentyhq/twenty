import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { msg } from '@lingui/core/macro';
import { IconAppWindow, IconListDetails, IconSettings } from 'twenty-ui/icon';
import { SETTINGS_OBJECT_DETAIL_TAB_IDS } from '~/pages/settings/data-model/constants/SettingsObjectDetailTabIds';

export const SETTINGS_OBJECT_DETAIL_TABS = {
  COMPONENT_INSTANCE_ID: 'setting-object-details-tab-list',
  TABS_IDS: SETTINGS_OBJECT_DETAIL_TAB_IDS,
  TABS: [
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.FIELDS,
      title: msg`Fields`,
      Icon: IconListDetails,
      keywords: [msg`Relations`],
    },
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.SETTINGS,
      title: msg`Settings`,
      Icon: IconSettings,
      keywords: [
        msg`Validation rules`,
        msg`Related records`,
        msg`Manage indexes`,
      ],
    },
    {
      id: SETTINGS_OBJECT_DETAIL_TAB_IDS.LAYOUT,
      title: msg`Layout`,
      Icon: IconAppWindow,
      keywords: [msg`Record page`],
    },
  ] satisfies SettingsTabDefinition[],
};
