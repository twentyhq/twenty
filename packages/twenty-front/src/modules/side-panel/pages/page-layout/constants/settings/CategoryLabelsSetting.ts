import { CHART_CONFIGURATION_SETTING_LABELS } from '@/side-panel/pages/page-layout/constants/settings/ChartConfigurationSettingLabels';
import { CHART_CONFIGURATION_SETTING_IDS } from '@/side-panel/pages/page-layout/types/ChartConfigurationSettingIds';
import { type ChartSettingsItem } from '@/side-panel/pages/page-layout/types/ChartSettingsGroup';
import { IconTag } from 'twenty-ui/icon';

export const CATEGORY_LABELS_SETTING: ChartSettingsItem = {
  isBoolean: true,
  Icon: IconTag,
  label: CHART_CONFIGURATION_SETTING_LABELS.CATEGORY_LABELS,
  id: CHART_CONFIGURATION_SETTING_IDS.CATEGORY_LABELS,
};
