import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type AdvancedFilterRootFilterOperandAndValueContainerComponent } from '@/object-record/advanced-filter/types/AdvancedFilterRootFilterOperandAndValueContainerComponent';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { createContext } from 'react';

type AdvancedFilterContextType = {
  onUpdate?: () => void;
  isWorkflowFindRecords?: boolean;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  RootFilterOperandAndValueContainer?: AdvancedFilterRootFilterOperandAndValueContainerComponent;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldHideRelationFields?: boolean;
};

export const AdvancedFilterContext = createContext<AdvancedFilterContextType>(
  {} as AdvancedFilterContextType,
);
