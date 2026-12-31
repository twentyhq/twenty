import { SidePanelCoreObjectFiltersPage } from '@/object-core/filters/components/SidePanelCoreObjectFiltersPage';
import { CORE_WORKFLOW_FILTER_FIELDS } from '@/object-core/workflows/constants/CoreWorkflowFilterFields';
import {
  CORE_WORKFLOWS_FILTER_INSTANCE_ID,
  coreWorkflowsFilterSettingsState,
} from '@/object-core/workflows/states/coreWorkflowsFilterSettingsState';

export const SidePanelCoreWorkflowFiltersPage = () => (
  <SidePanelCoreObjectFiltersPage
    instanceId={CORE_WORKFLOWS_FILTER_INSTANCE_ID}
    filterFields={CORE_WORKFLOW_FILTER_FIELDS}
    filterSettingsState={coreWorkflowsFilterSettingsState}
  />
);
