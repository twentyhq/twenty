import { EMPTY_CORE_OBJECTS_SELECTION } from '@/object-core/constants/EmptyCoreObjectsSelection';
import { type CoreObjectsSelection } from '@/object-core/types/CoreObjectsSelection';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const getSelectedCoreObjectRowIds = ({
  selection,
  currentFilterSettings,
}: {
  selection: CoreObjectsSelection;
  currentFilterSettings: FilterSettings;
}): string[] =>
  selection.filterSettings === currentFilterSettings
    ? selection.rowIds
    : EMPTY_CORE_OBJECTS_SELECTION.rowIds;
