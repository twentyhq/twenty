import { SidePanelPages } from 'twenty-shared/types';

import { type CoreObjectFilters } from '@/object-core/filters/types/CoreObjectFilters';
import { CORE_AGENT_FILTER_FIELDS } from '@/object-core/agents/constants/CoreAgentFilterFields';
import { CORE_AGENTS_DEFAULT_FILTER_SETTINGS } from '@/object-core/agents/constants/CoreAgentsDefaultFilterSettings';
import { coreAgentsFilterSettingsState } from '@/object-core/agents/states/coreAgentsFilterSettingsState';

export const CORE_AGENT_FILTERS: CoreObjectFilters = {
  instanceId: 'core-agents-filters',
  filterFields: CORE_AGENT_FILTER_FIELDS,
  filterSettingsState: coreAgentsFilterSettingsState,
  defaultFilterSettings: CORE_AGENTS_DEFAULT_FILTER_SETTINGS,
  sidePanelPage: SidePanelPages.AgentCoreFilters,
};
