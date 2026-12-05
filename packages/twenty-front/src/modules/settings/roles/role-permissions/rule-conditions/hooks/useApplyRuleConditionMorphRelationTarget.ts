/* @license Enterprise */

import { RecordFilterOperand } from 'twenty-shared/types';

import { fieldMetadataItemIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemIdUsedInDropdownComponentState';
import { objectFilterDropdownCurrentRecordFilterComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownCurrentRecordFilterComponentState';
import { objectFilterDropdownSearchInputComponentState } from '@/object-record/object-filter-dropdown/states/objectFilterDropdownSearchInputComponentState';
import { relationTargetFieldMetadataIdUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/relationTargetFieldMetadataIdUsedInDropdownComponentState';
import { selectedOperandInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/selectedOperandInDropdownComponentState';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { useUpsertRecordFilter } from '@/object-record/record-filter/hooks/useUpsertRecordFilter';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useAtomComponentStateCallbackState } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateCallbackState';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { useStore } from 'jotai';

export const useApplyRuleConditionMorphRelationTarget = () => {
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
  const currentRecordFilters = useAtomComponentStateCallbackState(
    currentRecordFiltersComponentState,
  );
  const store = useStore();
  const { upsertRecordFilter } = useUpsertRecordFilter();

  const applyRuleConditionMorphRelationTarget = ({
    recordFilterId,
    morphRelationTargetFieldMetadataId,
    label,
  }: {
    recordFilterId: string;
    morphRelationTargetFieldMetadataId: string;
    label: string;
  }) => {
    const existingRecordFilter = store
      .get(currentRecordFilters)
      .find((recordFilter) => recordFilter.id === recordFilterId);

    const recordFilter = {
      id: recordFilterId,
      fieldMetadataId: morphRelationTargetFieldMetadataId,
      displayValue: '',
      operand: RecordFilterOperand.IS_EMPTY,
      value: '',
      recordFilterGroupId: existingRecordFilter?.recordFilterGroupId,
      positionInRecordFilterGroup:
        existingRecordFilter?.positionInRecordFilterGroup,
      type: 'RELATION',
      label,
      subFieldName: null,
      relationTargetFieldMetadataId: null,
    } satisfies RecordFilter;

    setFieldMetadataItemIdUsedInDropdown(morphRelationTargetFieldMetadataId);
    setSelectedOperandInDropdown(RecordFilterOperand.IS_EMPTY);
    setSubFieldNameUsedInDropdown(null);
    setRelationTargetFieldMetadataIdUsedInDropdown(null);
    setObjectFilterDropdownSearchInput('');
    setObjectFilterDropdownCurrentRecordFilter(recordFilter);
    upsertRecordFilter(recordFilter);
  };

  return { applyRuleConditionMorphRelationTarget };
};
