import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getOperandLabel } from '@/object-record/object-filter-dropdown/utils/getOperandLabel';
import { DashboardRelationFilterRecordPicker } from '@/page-layout/dashboard-filters/components/DashboardRelationFilterRecordPicker';
import { DASHBOARD_RELATION_FILTER_OPERANDS } from '@/page-layout/dashboard-filters/constants/DashboardRelationFilterOperands';
import { useSetDashboardFilterValue } from '@/page-layout/dashboard-filters/hooks/useSetDashboardFilterValue';
import { DropdownMenuInnerSelect } from '@/ui/layout/dropdown/components/DropdownMenuInnerSelect';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useLingui } from '@lingui/react/macro';
import { isDefined, isEmptinessOperand } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { type SelectOption } from 'twenty-ui/primitives/input';
import {
  type PageLayoutFilter,
  type PageLayoutFilterDefaultValue,
  ViewFilterOperand,
} from '~/generated-metadata/graphql';

type DashboardRelationFilterDropdownContentProps = {
  relationFilter: Pick<PageLayoutFilter, 'id' | 'label' | 'defaultValue'>;
  targetObjectMetadataItem:
    | Pick<EnrichedObjectMetadataItem, 'nameSingular' | 'labelPlural'>
    | undefined;
};

export const DashboardRelationFilterDropdownContent = ({
  relationFilter,
  targetObjectMetadataItem,
}: DashboardRelationFilterDropdownContentProps) => {
  const { t } = useLingui();
  const { setDashboardFilterValue } = useSetDashboardFilterValue();
  const filterValue: PageLayoutFilterDefaultValue =
    relationFilter.defaultValue ?? { operand: ViewFilterOperand.IS, value: '' };

  const operandOptions: SelectOption[] = DASHBOARD_RELATION_FILTER_OPERANDS.map(
    (operand) => ({ label: getOperandLabel(operand), value: operand }),
  );

  const handleOperandChange = ({ value }: SelectOption) => {
    const operand = DASHBOARD_RELATION_FILTER_OPERANDS.find(
      (relationOperand) => relationOperand === value,
    );

    if (!isDefined(operand)) {
      return;
    }

    setDashboardFilterValue({
      filterId: relationFilter.id,
      value: {
        operand,
        value: isEmptinessOperand(operand) ? '' : filterValue.value,
      },
    });
  };

  const isRecordPickerVisible =
    isDefined(targetObjectMetadataItem) &&
    !isEmptinessOperand(filterValue.operand);

  return (
    <>
      <Dropdown.Header>
        <Dropdown.Title>{relationFilter.label}</Dropdown.Title>
        <Dropdown.Close aria-label={t`Close`} />
      </Dropdown.Header>
      <DropdownMenuInnerSelect
        dropdownId={`dashboard-filter-${relationFilter.id}-operand`}
        aria-label={t`Operand`}
        selectedOption={
          operandOptions.find(({ value }) => value === filterValue.operand) ??
          operandOptions[0]
        }
        onChange={handleOperandChange}
        options={operandOptions}
        widthInPixels={GenericDropdownContentWidth.Large}
      />
      {isRecordPickerVisible && (
        <DashboardRelationFilterRecordPicker
          relationFilter={relationFilter}
          filterValue={filterValue}
          targetObjectMetadataItem={targetObjectMetadataItem}
        />
      )}
    </>
  );
};
