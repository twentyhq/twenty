import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { createContext, type ComponentType, type ReactNode } from 'react';

export type RootFilterOperandAndValueContainerComponent = ComponentType<{
  recordFilter: RecordFilter;
  operandSelect: ReactNode;
  valueInput: ReactNode;
}>;

type AdvancedFilterContextType = {
  onUpdate?: () => void;
  isWorkflowFindRecords?: boolean;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  RootFilterOperandAndValueContainer?: RootFilterOperandAndValueContainerComponent;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldHideRelationFields?: boolean;
};

export const AdvancedFilterContext = createContext<AdvancedFilterContextType>(
  {} as AdvancedFilterContextType,
);
