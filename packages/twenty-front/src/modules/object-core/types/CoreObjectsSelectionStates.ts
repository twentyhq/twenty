import { type CoreObjectsSelection } from '@/object-core/types/CoreObjectsSelection';
import { type State } from '@/ui/utilities/state/jotai/types/State';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export type CoreObjectsSelectionStates = {
  selectionState: State<CoreObjectsSelection>;
  filterSettingsState: State<FilterSettings>;
};
