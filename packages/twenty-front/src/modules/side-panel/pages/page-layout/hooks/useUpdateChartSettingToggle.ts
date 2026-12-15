import { type ChartConfiguration } from '@/side-panel/pages/page-layout/types/ChartConfiguration';
import { CHART_CONFIGURATION_SETTING_IDS } from '@/side-panel/pages/page-layout/types/ChartConfigurationSettingIds';
import { getConfigKeyFromSettingId } from '@/side-panel/pages/page-layout/utils/getConfigKeyFromSettingId';
import { isDefined } from 'twenty-shared/utils';
import { BarChartGroupMode } from '~/generated-metadata/graphql';
import { useChartSettingsValues } from './useChartSettingsValues';
import { useUpdateCurrentWidgetConfig } from './useUpdateCurrentWidgetConfig';

const isSettingValueEnabled = (value: boolean | string | undefined) =>
  isDefined(value) && value !== false && value !== '';

export const useUpdateChartSettingToggle = ({
  pageLayoutId,
  objectMetadataId,
  configuration,
}: {
  pageLayoutId: string;
  objectMetadataId: string;
  configuration: ChartConfiguration;
}) => {
  const { updateCurrentWidgetConfig } =
    useUpdateCurrentWidgetConfig(pageLayoutId);

  const { getChartSettingsValues } = useChartSettingsValues({
    objectMetadataId,
    configuration,
  });

  const updateChartSettingToggle = (
    settingId: CHART_CONFIGURATION_SETTING_IDS,
  ) => {
    const configKey = getConfigKeyFromSettingId(settingId);

    if (settingId === CHART_CONFIGURATION_SETTING_IDS.STACKED_BARS) {
      const isCurrentlyStacked = isSettingValueEnabled(
        getChartSettingsValues(settingId),
      );
      const newGroupMode = isCurrentlyStacked
        ? BarChartGroupMode.GROUPED
        : BarChartGroupMode.STACKED;

      updateCurrentWidgetConfig({
        configToUpdate: {
          groupMode: newGroupMode,
        },
      });
      return;
    }

    if (settingId === CHART_CONFIGURATION_SETTING_IDS.STACKED_LINES) {
      const isCurrentlyStacked = isSettingValueEnabled(
        getChartSettingsValues(settingId),
      );

      updateCurrentWidgetConfig({
        configToUpdate: {
          isStacked: !isCurrentlyStacked,
        },
      });
      return;
    }

    const newValue = !isSettingValueEnabled(getChartSettingsValues(settingId));

    updateCurrentWidgetConfig({
      configToUpdate: {
        [configKey]: newValue,
      },
    });
  };

  return { updateChartSettingToggle };
};
