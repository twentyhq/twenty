import { getDashboardFilterIcon } from '@/page-layout/dashboard-filters/utils/getDashboardFilterIcon';
import { useIcons } from 'twenty-ui/icon/provider';
import { flattenedFieldMetadataItemsSelector } from '@/object-metadata/states/flattenedFieldMetadataItemsSelector';
import { AdvancedFilterRuleOptionsDropdown } from '@/object-record/advanced-filter/components/AdvancedFilterRuleOptionsDropdown';
import { AdvancedFilterSidePanelColumn } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelColumn';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { getCompositeSubFieldLabel } from '@/object-record/object-filter-dropdown/utils/getCompositeSubFieldLabel';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { isValidSubFieldName } from '@/settings/data-model/utils/isValidSubFieldName';
import { isNonEmptyString } from '@sniptt/guards';
import { getRecordFilterTypeAndLabelFromFieldMetadata } from '@/object-record/record-filter/utils/getRecordFilterTypeAndLabelFromFieldMetadata';
import { type DashboardFilterBindingField } from '@/page-layout/dashboard-filters/types/DashboardFilterBindingField';
import { DASHBOARD_FILTER_TYPE_ICONS } from '@/page-layout/dashboard-filters/constants/DashboardFilterTypeIcons';
import { dashboardDraftFiltersComponentSelector } from '@/page-layout/dashboard-filters/states/selectors/dashboardDraftFiltersComponentSelector';
import { isFieldCompatibleWithDashboardFilter } from '@/page-layout/dashboard-filters/utils/isFieldCompatibleWithDashboardFilter';
import { DashboardFilterPicker } from '@/side-panel/pages/page-layout/components/DashboardFilterPicker';
import { usePageLayoutSidePanelTarget } from '@/side-panel/pages/page-layout/hooks/usePageLayoutSidePanelTarget';
import { useDisconnectDashboardFilter } from '@/side-panel/pages/page-layout/hooks/useDisconnectDashboardFilter';
import { useSetDashboardFilterBinding } from '@/side-panel/pages/page-layout/hooks/useSetDashboardFilterBinding';
import { BaseChip } from '@/ui/input/components/BaseChip';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const DASHBOARD_FILTER_CHIP_MAX_WIDTH = 220;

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

type DashboardFilterRuleProps = {
  widgetId: string;
  filterId: string;
  bindingField: DashboardFilterBindingField;
  isFirstCondition: boolean;
};

export const DashboardFilterRule = ({
  widgetId,
  filterId,
  bindingField,
  isFirstCondition,
}: DashboardFilterRuleProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const { t } = useLingui();
  const { pageLayoutId } = usePageLayoutSidePanelTarget();
  const { objectMetadataItem } = useContext(AdvancedFilterContext);
  const flattenedFieldMetadataItems = useAtomStateValue(
    flattenedFieldMetadataItemsSelector,
  );
  const filters = useAtomComponentSelectorValue(
    dashboardDraftFiltersComponentSelector,
    pageLayoutId,
  );
  const { filterableFieldMetadataItems } = useFilterableFieldMetadataItems(
    objectMetadataItem.id,
  );
  const { setDashboardFilterBinding } = useSetDashboardFilterBinding();
  const { disconnectDashboardFilter } = useDisconnectDashboardFilter();

  const filter = filters.find(({ id }) => id === filterId);
  const { fieldMetadataId } = bindingField;
  const fieldTypeAndLabel = getRecordFilterTypeAndLabelFromFieldMetadata({
    fieldMetadataId,
    relationTargetFieldMetadataId: bindingField.relationTargetFieldMetadataId,
    fieldMetadataItems: flattenedFieldMetadataItems,
  });

  if (!isDefined(filter) || !isDefined(fieldTypeAndLabel)) {
    return null;
  }

  const isBoundToWholeField =
    !isDefined(bindingField.relationTargetFieldMetadataId) &&
    !isDefined(bindingField.subFieldName);

  const compatibleFieldMetadataItems = filterableFieldMetadataItems.filter(
    (field) => isFieldCompatibleWithDashboardFilter({ field, filter }),
  );
  const FilterTypeIcon = DASHBOARD_FILTER_TYPE_ICONS[filter.type];
  const FilterIcon = getDashboardFilterIcon({ filter, getIcon });
  const dropdownId = `dashboard-filter-rule-${widgetId}-${filterId}`;
  const subFieldLabel =
    isCompositeFieldType(fieldTypeAndLabel.type) &&
    isNonEmptyString(bindingField.subFieldName) &&
    isValidSubFieldName(bindingField.subFieldName)
      ? getCompositeSubFieldLabel(
          fieldTypeAndLabel.type,
          bindingField.subFieldName,
        )
      : '';
  const fieldLabel = isNonEmptyString(subFieldLabel)
    ? `${fieldTypeAndLabel.label} / ${subFieldLabel}`
    : fieldTypeAndLabel.label;
  const filterLabel = filter.label;

  return (
    <AdvancedFilterSidePanelColumn>
      <StyledHeader>
        <div>{isFirstCondition ? t`Where` : t`And`}</div>
        <AdvancedFilterRuleOptionsDropdown
          dropdownId={`${dropdownId}-options`}
          onRemove={() =>
            setDashboardFilterBinding({ filterId, bindingField: null })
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
                selected={
                  isBoundToWholeField &&
                  compatibleFieldMetadataItem.id === fieldMetadataId
                }
                onSelect={() =>
                  setDashboardFilterBinding({
                    filterId,
                    bindingField: {
                      fieldMetadataId: compatibleFieldMetadataItem.id,
                      relationTargetFieldMetadataId: null,
                      subFieldName: null,
                    },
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
                leftIcon={
                  <FilterIcon
                    size={theme.icon.size.sm}
                    stroke={theme.icon.stroke.sm}
                  />
                }
                maxWidth={DASHBOARD_FILTER_CHIP_MAX_WIDTH}
                onRemove={() =>
                  disconnectDashboardFilter({
                    filterId,
                    bindingField,
                    fieldTypeAndLabel,
                  })
                }
                removeAriaLabel={t`Disconnect ${filterLabel}`}
              />
            </StyledChipContainer>
          </FormFieldInputInnerContainer>
          <DashboardFilterPicker
            dropdownId={dropdownId}
            bindingField={bindingField}
            selectedFilterId={filterId}
          />
        </FormFieldInputRowContainer>
      </FormFieldInputContainer>
    </AdvancedFilterSidePanelColumn>
  );
};
