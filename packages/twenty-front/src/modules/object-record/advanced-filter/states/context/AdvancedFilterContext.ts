import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type AdvancedFilterRootFilterValueInputContainerComponent } from '@/object-record/advanced-filter/types/AdvancedFilterRootFilterValueInputContainerComponent';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { createContext } from 'react';

type AdvancedFilterContextType = {
  onUpdate?: () => void;
  isWorkflowFindRecords?: boolean;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
  RootFilterValueInputContainer?: AdvancedFilterRootFilterValueInputContainerComponent;
  objectMetadataItem: EnrichedObjectMetadataItem;
  shouldHideRelationFields?: boolean;
};

export const AdvancedFilterContext = createContext<AdvancedFilterContextType>(
  {} as AdvancedFilterContextType,
);
