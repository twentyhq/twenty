import { AdvancedFilterRuleOptionsDropdown } from '@/object-record/advanced-filter/components/AdvancedFilterRuleOptionsDropdown';
import { AdvancedFilterSidePanelColumn } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { isFieldCompatibleWithDashboardFilter } from '@/page-layout/dashboard-filters/utils/isFieldCompatibleWithDashboardFilter';
import { ChartDashboardFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardFilterPicker';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useDisconnectChartDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useDisconnectChartDashboardFilter';
import { useSetChartDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetChartDashboardFilterBinding';
import { BaseChip } from '@/ui/input/components/BaseChip';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { themeCssVariables } from 'twenty-ui/theme';

const CHART_DASHBOARD_FILTER_CHIP_MAX_WIDTH = 220;

const StyledHeader = styled.div`
  align-items: center;
  display: flex;
  justify-content: space-between;
  min-height: ${themeCssVariables.spacing[8]};
`;

const StyledChipContainer = styled.div`
  align-items: center;
  display: flex;
  margin-left: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

type ChartDashboardFilterRuleProps = {
  widgetId: string;
  filterId: string;
  fieldMetadataId: string;
  isFirstCondition: boolean;
};

export const ChartDashboardFilterRule = ({
  widgetId,
  filterId,
  fieldMetadataId,
  isFirstCondition,
}: ChartDashboardFilterRuleProps) => {
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const { filterableFieldMetadataItems } = useFilterableFieldMetadataItems(
    objectMetadataItem.id,
  );
  const { setChartDashboardFilterBinding } =
    useSetChartDashboardFilterBinding();
  const { disconnectChartDashboardFilter } =
    useDisconnectChartDashboardFilter();

  const filter = filters.find(({ id }) => id === filterId);
  const fieldMetadataItem = objectMetadataItem.fields.find(
    ({ id }) => id === fieldMetadataId,
  );

  if (!isDefined(filter) || !isDefined(fieldMetadataItem)) {
    return null;
  }

  const compatibleFieldMetadataItems = filterableFieldMetadataItems.filter(
    (field) => isFieldCompatibleWithDashboardFilter({ field, filter }),
  );
  const FilterTypeIcon = DASHBOARD_FILTER_TYPE_ICONS[filter.type];
  const dropdownId = `chart-dashboard-filter-${widgetId}-${filterId}`;
  const fieldLabel = fieldMetadataItem.label;
  const filterLabel = filter.label;

  return (
    <AdvancedFilterSidePanelColumn>
      <StyledHeader>
        <div>{isFirstCondition ? t`Where` : t`And`}</div>
        <AdvancedFilterRuleOptionsDropdown
          dropdownId={`${dropdownId}-options`}
          onRemove={() =>
            setChartDashboardFilterBinding({ filterId, fieldMetadataId: null })
          }
        />
      </StyledHeader>
      <DropdownRoot dropdownId={`${dropdownId}-field`} type="picker">
        <Dropdown.Trigger
          aria-label={t`Field: ${fieldLabel}`}
          render={<div />}
          nativeButton={false}
        >
          <SelectControl
            selectedOption={{
              label: fieldLabel,
              value: fieldMetadataId,
              Icon: FilterTypeIcon,
            }}
          />
        </Dropdown.Trigger>
        <DropdownContent
          align="start"
          width={GenericDropdownContentWidth.ExtraLarge}
        >
          <Dropdown.Section scrollable>
            {compatibleFieldMetadataItems.map((compatibleFieldMetadataItem) => (
              <Dropdown.OptionItem
                key={compatibleFieldMetadataItem.id}
                selected={compatibleFieldMetadataItem.id === fieldMetadataId}
                onSelect={() =>
                  setChartDashboardFilterBinding({
                    filterId,
                    fieldMetadataId: compatibleFieldMetadataItem.id,
                  })
                }
                startIcon={<FilterTypeIcon />}
              >
                {compatibleFieldMetadataItem.label}
              </Dropdown.OptionItem>
            ))}
          </Dropdown.Section>
        </DropdownContent>
      </DropdownRoot>
      <FormFieldInputContainer>
        <FormFieldInputRowContainer>
          <FormFieldInputInnerContainer
            formFieldInputInstanceId={dropdownId}
            hasRightElement
          >
            <StyledChipContainer>
              <BaseChip
                label={filterLabel}
                maxWidth={CHART_DASHBOARD_FILTER_CHIP_MAX_WIDTH}
                onRemove={() =>
                  disconnectChartDashboardFilter({
                    filterId,
                    fieldMetadataItem,
                  })
                }
                removeAriaLabel={t`Disconnect ${filterLabel}`}
              />
            </StyledChipContainer>
          </FormFieldInputInnerContainer>
          <ChartDashboardFilterPicker
            dropdownId={dropdownId}
            fieldMetadataId={fieldMetadataId}
            selectedFilterId={filterId}
          />
        </FormFieldInputRowContainer>
      </FormFieldInputContainer>
    </AdvancedFilterSidePanelColumn>
  );
};
