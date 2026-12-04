/* @license Enterprise */

import { useContext } from 'react';
import { FieldMetadataType, RecordFilterOperand } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { AdvancedFilterRecordFilterOperandSelectContent } from '@/object-record/advanced-filter/components/AdvancedFilterRecordFilterOperandSelectContent';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { AdvancedFilterSidePanelRecordFilterOperandSelect } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelRecordFilterOperandSelect';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const MORPH_RELATION_OPERANDS = [
  RecordFilterOperand.IS_EMPTY,
  RecordFilterOperand.IS_NOT_EMPTY,
];

type SettingsRoleRuleConditionOperandSelectProps = {
  recordFilterId: string;
};

export const SettingsRoleRuleConditionOperandSelect = ({
  recordFilterId,
}: SettingsRoleRuleConditionOperandSelectProps) => {
  const { readonly } = useContext(AdvancedFilterContext);
  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const recordFilter = currentRecordFilters.find(
    (filter) => filter.id === recordFilterId,
  );

  const { fieldMetadataItem } = useFieldMetadataItemById(
    recordFilter?.fieldMetadataId ?? '',
  );

  if (
    isDefined(recordFilter) &&
    readonly !== true &&
    fieldMetadataItem?.type === FieldMetadataType.MORPH_RELATION
  ) {
    return (
      <AdvancedFilterRecordFilterOperandSelectContent
        recordFilterId={recordFilterId}
        filter={recordFilter}
        operandsForFilterType={MORPH_RELATION_OPERANDS}
      />
    );
  }

  return (
    <AdvancedFilterSidePanelRecordFilterOperandSelect
      recordFilterId={recordFilterId}
    />
  );
};
