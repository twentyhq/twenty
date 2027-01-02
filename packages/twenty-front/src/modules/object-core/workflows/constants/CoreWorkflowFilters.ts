import { SidePanelPages } from 'twenty-shared/types';

import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { CORE_WORKFLOW_FILTER_FIELDS } from '@/object-core/workflows/constants/CoreWorkflowFilterFields';
import { CORE_WORKFLOWS_DEFAULT_FILTER_SETTINGS } from '@/object-core/workflows/constants/CoreWorkflowsDefaultFilterSettings';
import { coreWorkflowsFilterSettingsState } from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';

export const CORE_WORKFLOW_FILTERS: CoreObjectFilters = {
  instanceId: 'core-workflows-filters',
  filterFields: CORE_WORKFLOW_FILTER_FIELDS,
  filterSettingsState: coreWorkflowsFilterSettingsState,
  defaultFilterSettings: CORE_WORKFLOWS_DEFAULT_FILTER_SETTINGS,
  sidePanelPage: SidePanelPages.WorkflowCoreFilters,
};
