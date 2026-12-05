import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { createContext, type ReactNode } from 'react';

type AdvancedFilterContextType = {
  onUpdate?: () => void;
  isWorkflowFindRecords?: boolean;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  renderRootFilterValueAction?: (recordFilter: RecordFilter) => ReactNode;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldHideRelationFields?: boolean;
};

export const AdvancedFilterContext = createContext<AdvancedFilterContextType>(
  {} as AdvancedFilterContextType,
);
