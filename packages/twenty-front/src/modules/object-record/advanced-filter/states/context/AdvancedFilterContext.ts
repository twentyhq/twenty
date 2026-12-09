import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordFilterGroup } from '@/object-record/record-filter-group/types/RecordFilterGroup';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { createContext, type ComponentType, type ReactNode } from 'react';

export type FilterOperandAndValueContainerComponent = ComponentType<{
  recordFilter: Pick<
    RecordFilter,
    | 'id'
    | 'fieldMetadataId'
    | 'operand'
    | 'relationTargetFieldMetadataId'
    | 'subFieldName'
  >;
  recordFilterGroup: Pick<
    RecordFilterGroup,
    'parentRecordFilterGroupId' | 'logicalOperator'
  >;
  operandSelect: ReactNode;
  valueInput: ReactNode;
}>;

type AdvancedFilterContextType = {
  onUpdate?: () => void;
  isWorkflowFindRecords?: boolean;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  FilterOperandAndValueContainer?: FilterOperandAndValueContainerComponent;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldHideRelationFields?: boolean;
};

export const AdvancedFilterContext = createContext<AdvancedFilterContextType>(
  {} as AdvancedFilterContextType,
);
