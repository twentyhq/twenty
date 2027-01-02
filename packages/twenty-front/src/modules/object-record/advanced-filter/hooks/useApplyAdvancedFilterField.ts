import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getDefaultAdvancedFilterOperand } from '@/object-record/advanced-filter/utils/getDefaultAdvancedFilterOperand';
import { useGetInitialFilterValue } from '@/object-record/object-filter-dropdown/hooks/useGetInitialFilterValue';
import { fieldMetadataItemIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemIdUsedInDropdownComponentState';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { relationTargetFieldMetadataIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/relationTargetFieldMetadataIdUsedInDropdownComponentState';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { getRelationTargetFieldLabel } from '@/object-metadata/utils/getRelationTargetFieldLabel';
import { getRecordFilterOperands } from '@/object-record/record-filter/utils/getRecordFilterOperands';
import { type CompositeFieldSubFieldName } from '@/settings/data-model/types/CompositeFieldSubFieldName';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { getFilterTypeFromFieldType, isDefined } from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';

type ApplyAdvancedFilterFieldParams = {
  sourceFieldMetadataItem: FieldMetadataItem;
  subFieldName?: CompositeFieldSubFieldName | null;
  relationTargetFieldMetadataItem?: FieldMetadataItem;
  recordFilterId: string;
};

// The source field can be narrowed to a composite sub-field, or traversed when
// it is a relation: the filter type then comes from the related object's field.
export const useApplyAdvancedFilterField = () => {
  const setSelectedOperandInDropdown = useSetAtomComponentState(
    selectedOperandInDropdownComponentState,
  );

  const setFieldMetadataItemIdUsedInDropdown = useSetAtomComponentState(
    fieldMetadataItemIdUsedInDropdownComponentState,
  );

  const setObjectFilterDropdownSearchInput = useSetAtomComponentState(
    objectFilterDropdownSearchInputComponentState,
  );

  const setSubFieldNameUsedInDropdown = useSetAtomComponentState(
    subFieldNameUsedInDropdownComponentState,
  );

  const setRelationTargetFieldMetadataIdUsedInDropdown =
    useSetAtomComponentState(
      relationTargetFieldMetadataIdUsedInDropdownComponentState,
    );

  const setObjectFilterDropdownCurrentRecordFilter = useSetAtomComponentState(
    objectFilterDropdownCurrentRecordFilterComponentState,
  );

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const { upsertRecordFilter } = useUpsertRecordFilter();
  const { getInitialFilterValue } = useGetInitialFilterValue();

  const applyAdvancedFilterField = ({
    sourceFieldMetadataItem,
    subFieldName = null,
    relationTargetFieldMetadataItem,
    recordFilterId,
  }: ApplyAdvancedFilterFieldParams) => {
    setFieldMetadataItemIdUsedInDropdown(sourceFieldMetadataItem.id);

    const filterType = getFilterTypeFromFieldType(
      (relationTargetFieldMetadataItem ?? sourceFieldMetadataItem).type,
    );

    const operand = isDefined(relationTargetFieldMetadataItem)
      ? getRecordFilterOperands({ filterType, subFieldName })[0]
      : getDefaultAdvancedFilterOperand({ filterType, subFieldName });

    if (!isDefined(operand)) {
      throw new Error(
        doNotTranslate(
          `No valid operand found for filter type: ${filterType} and subFieldName: ${subFieldName}`,
        ),
      );
    }

    setSelectedOperandInDropdown(operand);

    const { value, displayValue } = getInitialFilterValue(filterType, operand);

    const existingRecordFilter = currentRecordFilters.find(
      (recordFilter) => recordFilter.id === recordFilterId,
    );

    const newAdvancedFilter = {
      id: recordFilterId,
      fieldMetadataId: sourceFieldMetadataItem.id,
      displayValue,
      operand,
      value,
      recordFilterGroupId: existingRecordFilter?.recordFilterGroupId,
      positionInRecordFilterGroup:
        existingRecordFilter?.positionInRecordFilterGroup,
      type: filterType,
      label: isDefined(relationTargetFieldMetadataItem)
        ? getRelationTargetFieldLabel({
            sourceFieldMetadataItem,
            relationTargetFieldMetadataItem,
          })
        : sourceFieldMetadataItem.label,
      subFieldName,
      relationTargetFieldMetadataId:
        relationTargetFieldMetadataItem?.id ?? null,
    } satisfies RecordFilter;

    setSubFieldNameUsedInDropdown(subFieldName);
    setRelationTargetFieldMetadataIdUsedInDropdown(
      relationTargetFieldMetadataItem?.id ?? null,
    );

    setObjectFilterDropdownSearchInput('');

    setObjectFilterDropdownCurrentRecordFilter(newAdvancedFilter);
    upsertRecordFilter(newAdvancedFilter);
  };

  return {
    applyAdvancedFilterField,
  };
};
