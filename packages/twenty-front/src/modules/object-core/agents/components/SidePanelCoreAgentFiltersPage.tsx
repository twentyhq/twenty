import { SidePanelCoreObjectFiltersPage } from '@/object-core/filters/components/SidePanelCoreObjectFiltersPage';
import { CORE_AGENT_FILTER_FIELDS } from '@/object-core/agents/constants/CoreAgentFilterFields';
import {
  CORE_AGENTS_FILTER_INSTANCE_ID,
  coreAgentsFilterSettingsState,
} from '@/object-core/agents/states/coreAgentsFilterSettingsState';

export const SidePanelCoreAgentFiltersPage = () => (
  <SidePanelCoreObjectFiltersPage
    instanceId={CORE_AGENTS_FILTER_INSTANCE_ID}
    filterFields={CORE_AGENT_FILTER_FIELDS}
    filterSettingsState={coreAgentsFilterSettingsState}
  />
);
