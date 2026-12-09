import { ChartPaletteColorSample } from '@/side-panel/pages/page-layout/components/dropdown-content/ChartPaletteColorSample';
import { parseGraphColor } from '@/page-layout/widgets/graph/utils/parseGraphColor';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useUpdateCurrentWidgetConfig } from '@/side-panel/pages/page-layout/hooks/useUpdateCurrentWidgetConfig';
import { useWidgetInEditMode } from '@/side-panel/pages/page-layout/hooks/useWidgetInEditMode';
import { type ChartConfiguration } from '@/side-panel/pages/page-layout/types/ChartConfiguration';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { ThemeColorPickerMenu } from '@/ui/input/components/ThemeColorPickerMenu';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { useLingui } from '@lingui/react/macro';

export const ChartColorSelectionDropdownContent = () => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { widgetInEditMode } = useWidgetInEditMode(pageLayoutId);

  const { updateCurrentWidgetConfig } =
    useUpdateCurrentWidgetConfig(pageLayoutId);

  if (!isDefined(widgetInEditMode)) {
    return null;
  }

  if (
    isWidgetConfigurationOfType(
      widgetInEditMode.configuration,
      'IframeConfiguration',
    )
  ) {
    throw new Error(doNotTranslate('Invalid configuration type'));
  }

  const configuration = widgetInEditMode.configuration as ChartConfiguration;

  const isBarOrLineChart =
    isWidgetConfigurationOfType(configuration, 'BarChartConfiguration') ||
    isWidgetConfigurationOfType(configuration, 'LineChartConfiguration');
  const isPieChart = isWidgetConfigurationOfType(
    configuration,
    'PieChartConfiguration',
  );

  if (!isBarOrLineChart && !isPieChart) {
    return null;
  }

  const currentColor = parseGraphColor(configuration.color) ?? 'auto';

  return (
    <ThemeColorPickerMenu
      selectedColor={currentColor === 'auto' ? undefined : currentColor}
      onSelectColor={(color) =>
        updateCurrentWidgetConfig({ configToUpdate: { color } })
      }
      pinnedOptionLabel={t`Default palette`}
      pinnedOptionStartIcon={<ChartPaletteColorSample />}
      isPinnedOptionSelected={currentColor === 'auto'}
      onSelectPinnedOption={() =>
        updateCurrentWidgetConfig({ configToUpdate: { color: 'auto' } })
      }
    />
  );
};
