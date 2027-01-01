import { normalizeChartConfigurationFields } from '@/page-layout/widgets/graph/utils/normalizeChartConfigurationFields';
import { ChartSettingsDropdownSection } from '@/side-panel/pages/page-layout/components/chart-settings/ChartSettingsDropdownSection';
import { CHART_SORT_DROPDOWN_PAGE } from '@/side-panel/pages/page-layout/constants/ChartSortDropdownPage';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCheck } from 'twenty-ui/icon';
import { findFieldMetadataItemByFieldMetadataId } from '@/object-metadata/utils/findFieldMetadataItemByFieldMetadataId';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { ChartManualSortSubMenuContent } from '@/side-panel/pages/page-layout/components/dropdown-content/ChartManualSortSubMenuContent';
import { CHART_SORT_BY_OPTIONS } from '@/side-panel/pages/page-layout/constants/ChartSortByOptions';
import { getManualSortOrderFromConfig } from '@/side-panel/pages/page-layout/utils/getManualSortOrderFromConfig';
import { useGraphSortOptionLabels } from '@/side-panel/pages/page-layout/hooks/useGraphSortOptionLabels';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useUpdateCurrentWidgetConfig } from '@/side-panel/pages/page-layout/hooks/useUpdateCurrentWidgetConfig';
import { useWidgetInEditMode } from '@/side-panel/pages/page-layout/hooks/useWidgetInEditMode';
import { filterSortOptionsByFieldType } from '@/side-panel/pages/page-layout/utils/filterSortOptionsByFieldType';
import { getDefaultManualSortOrder } from '@/side-panel/pages/page-layout/utils/getDefaultManualSortOrder';
import { getSortIconForFieldType } from '@/side-panel/pages/page-layout/utils/getSortIconForFieldType';
import { isWidgetConfigurationOfType } from '@/side-panel/pages/page-layout/utils/isWidgetConfigurationOfType';
import { isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { GraphOrderBy } from '~/generated-metadata/graphql';

type ChartSortDropdownContentProps = {
  axis: 'primary' | 'secondary';
};

export const ChartSortDropdownContent = ({
  axis,
}: ChartSortDropdownContentProps) => {
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { widgetInEditMode } = useWidgetInEditMode(pageLayoutId);
  const { objectMetadataItems } = useObjectMetadataItems();
  const { updateCurrentWidgetConfig } =
    useUpdateCurrentWidgetConfig(pageLayoutId);

  const configuration = widgetInEditMode?.configuration;

  const isSecondaryAxis = axis === 'secondary';

  const isBarOrLineChart =
    isWidgetConfigurationOfType(configuration, 'BarChartConfiguration') ||
    isWidgetConfigurationOfType(configuration, 'LineChartConfiguration');
  const isPieChart =
    !isSecondaryAxis &&
    isWidgetConfigurationOfType(configuration, 'PieChartConfiguration');

  if (!isBarOrLineChart && !isPieChart) {
    throw new Error(doNotTranslate('Invalid configuration type'));
  }

  if (!isDefined(widgetInEditMode?.objectMetadataId)) {
    throw new Error(doNotTranslate('No data source in chart'));
  }

  const { getSortOptionLabel } = useGraphSortOptionLabels({
    objectMetadataId: widgetInEditMode.objectMetadataId,
  });

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.id === widgetInEditMode.objectMetadataId,
  );

  const {
    groupByFieldMetadataId,
    groupBySubFieldName,
    orderBy: currentOrderBy,
  } = isBarOrLineChart && isSecondaryAxis
    ? {
        groupByFieldMetadataId:
          configuration.secondaryAxisGroupByFieldMetadataId,
        groupBySubFieldName: undefined,
        orderBy: configuration.secondaryAxisOrderBy,
      }
    : normalizeChartConfigurationFields(configuration);

  const [orderByKey, manualSortOrderKey] = isPieChart
    ? ['orderBy', 'manualSortOrder']
    : [`${axis}AxisOrderBy`, `${axis}AxisManualSortOrder`];

  const groupByField = isDefined(groupByFieldMetadataId)
    ? findFieldMetadataItemByFieldMetadataId({
        fieldMetadataItems: objectMetadataItem?.fields,
        fieldMetadataId: groupByFieldMetadataId,
      })
    : undefined;

  if (!isDefined(groupByField)) {
    return null;
  }

  const handleSelect = (orderBy: GraphOrderBy) => {
    const configToUpdate: Record<string, unknown> = { [orderByKey]: orderBy };
    const shouldInitializeManualSortOrder =
      orderBy === GraphOrderBy.MANUAL &&
      !isDefined(getManualSortOrderFromConfig(configuration, axis));
    const shouldClearManualSortOrder =
      currentOrderBy === GraphOrderBy.MANUAL && orderBy !== GraphOrderBy.MANUAL;

    if (shouldInitializeManualSortOrder) {
      configToUpdate[manualSortOrderKey] = getDefaultManualSortOrder(
        groupByField.options,
      );
    }

    if (shouldClearManualSortOrder) {
      configToUpdate[manualSortOrderKey] = null;
    }

    updateCurrentWidgetConfig({ configToUpdate });
  };

  const availableOptions = filterSortOptionsByFieldType({
    options: isSecondaryAxis
      ? CHART_SORT_BY_OPTIONS.filter(
          ({ value }) =>
            value !== GraphOrderBy.VALUE_ASC &&
            value !== GraphOrderBy.VALUE_DESC,
        )
      : CHART_SORT_BY_OPTIONS,
    fieldType: groupByField.type,
  });

  return (
    <>
      <Dropdown.Page id={CHART_SORT_DROPDOWN_PAGE.ROOT}>
        <ChartSettingsDropdownSection>
          {availableOptions.map((sortOption) => {
            const isManualOption = sortOption.value === GraphOrderBy.MANUAL;
            const isSelected = currentOrderBy === sortOption.value;
            const startIcon = (
              <SelectOptionIcon
                Icon={
                  sortOption.icon ??
                  getSortIconForFieldType({
                    fieldType: groupByField.type,
                    orderBy: sortOption.value,
                  })
                }
              />
            );
            const label = (
              <OverflowingTextWithTooltip
                text={getSortOptionLabel({
                  graphOrderBy: sortOption.value,
                  groupByFieldMetadataId: groupByFieldMetadataId ?? '',
                  groupBySubFieldName: groupBySubFieldName ?? undefined,
                  aggregateFieldMetadataId:
                    configuration.aggregateFieldMetadataId ?? undefined,
                  aggregateOperation:
                    configuration.aggregateOperation ?? undefined,
                })}
              />
            );

            if (isManualOption) {
              return (
                <Dropdown.ActionItem
                  key={sortOption.value}
                  page={CHART_SORT_DROPDOWN_PAGE.MANUAL}
                  onClick={() => handleSelect(sortOption.value)}
                  aria-current={isSelected ? 'true' : undefined}
                  startIcon={startIcon}
                  endIcon={isSelected ? <IconCheck /> : undefined}
                >
                  {label}
                </Dropdown.ActionItem>
              );
            }

            return (
              <Dropdown.OptionItem
                key={sortOption.value}
                selected={isSelected}
                onSelect={() => handleSelect(sortOption.value)}
                startIcon={startIcon}
              >
                {label}
              </Dropdown.OptionItem>
            );
          })}
        </ChartSettingsDropdownSection>
      </Dropdown.Page>
      <Dropdown.Page id={CHART_SORT_DROPDOWN_PAGE.MANUAL} type="panel">
        <ChartManualSortSubMenuContent
          fieldMetadataItem={groupByField}
          axis={axis}
        />
      </Dropdown.Page>
    </>
  );
};
