import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { AdvancedFilterSidePanelColumn } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelColumn';
import { useFilterableFieldMetadataItems } from '@/object-record/record-filter/hooks/useFilterableFieldMetadataItems';
import { ChartDashboardDateFilterPicker } from '@/side-panel/pages/page-layout/components/ChartDashboardDateFilterPicker';
import { BaseChip } from '@/ui/input/components/BaseChip';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { FieldMetadataType } from 'twenty-shared/types';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconCalendarEvent } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { type UpdatePageLayoutFilterInput } from '~/generated-metadata/graphql';

const StyledValue = styled.div`
  align-items: center;
  background-color: ${themeCssVariables.background.transparent.lighter};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  display: flex;
  height: ${themeCssVariables.spacing[8]};
  padding: 0 ${themeCssVariables.spacing[9]} 0 ${themeCssVariables.spacing[2]};
  position: relative;
`;

type ChartDashboardDateFilterRuleProps = {
  widgetId: string;
  objectMetadataId: string;
  field: FieldMetadataItem;
  filter: Pick<UpdatePageLayoutFilterInput, 'id' | 'label'>;
  filters: Pick<UpdatePageLayoutFilterInput, 'id' | 'label'>[];
  isFirstCondition: boolean;
  onChangeField: (fieldId: string) => void;
  onConnect: (filter: { id: string; label: string }) => void;
  onDisconnect: () => void;
};

export const ChartDashboardDateFilterRule = ({
  widgetId,
  objectMetadataId,
  field,
  filter,
  filters,
  isFirstCondition,
  onChangeField,
  onConnect,
  onDisconnect,
}: ChartDashboardDateFilterRuleProps) => {
  const { t } = useLingui();
  const { filterableFieldMetadataItems } =
    useFilterableFieldMetadataItems(objectMetadataId);
  const dateFields = filterableFieldMetadataItems.filter(
    ({ type }) =>
      type === FieldMetadataType.DATE || type === FieldMetadataType.DATE_TIME,
  );
  const dropdownId = `chart-dashboard-filter-${widgetId}-${filter.id}`;

  return (
    <AdvancedFilterSidePanelColumn>
      <div>{isFirstCondition ? t`Where` : t`And`}</div>
      <DropdownRoot dropdownId={`${dropdownId}-field`} type="picker">
        <Dropdown.Trigger
          aria-label={t`Date field: ${field.label}`}
          render={<div />}
          nativeButton={false}
        >
          <SelectControl
            selectedOption={{
              label: field.label,
              value: field.id,
              Icon: IconCalendarEvent,
            }}
          />
        </Dropdown.Trigger>
        <DropdownContent
          align="start"
          width={GenericDropdownContentWidth.ExtraLarge}
        >
          <Dropdown.Section scrollable>
            {dateFields.map((dateField) => (
              <Dropdown.OptionItem
                key={dateField.id}
                selected={dateField.id === field.id}
                onSelect={() => onChangeField(dateField.id)}
                startIcon={<IconCalendarEvent />}
              >
                {dateField.label}
              </Dropdown.OptionItem>
            ))}
          </Dropdown.Section>
        </DropdownContent>
      </DropdownRoot>
      <StyledValue>
        <BaseChip
          label={filter.label}
          maxWidth={220}
          onRemove={onDisconnect}
          removeAriaLabel={t`Disconnect ${filter.label}`}
        />
        <ChartDashboardDateFilterPicker
          dropdownId={dropdownId}
          fieldLabel={field.label}
          selectedFilterId={filter.id}
          filters={filters}
          onConnect={onConnect}
        />
      </StyledValue>
    </AdvancedFilterSidePanelColumn>
  );
};
