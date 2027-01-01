import { type CoreObjectFilterField } from '@/object-core/filters/types/CoreObjectFilterField';
import { type CoreObjectFiltersSidePanelPage } from '@/object-core/filters/types/CoreObjectFiltersSidePanelPage';
import { type State } from '@/ui/utilities/state/jotai/types/State';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export type CoreObjectFilters = {
  instanceId: string;
  filterFields: CoreObjectFilterField[];
  filterSettingsState: State<FilterSettings>;
  defaultFilterSettings: FilterSettings;
  sidePanelPage: CoreObjectFiltersSidePanelPage;
};
