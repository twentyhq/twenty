import { CORE_AGENTS_DEFAULT_FILTER_SETTINGS } from '@/object-core/agents/constants/CoreAgentsDefaultFilterSettings';
import { createCoreObjectFilterSettingsState } from '@/object-core/filters/utils/createCoreObjectFilterSettingsState';

export const coreAgentsFilterSettingsState =
  createCoreObjectFilterSettingsState({
    key: 'coreAgentsFilterSettingsState',
    defaultValue: CORE_AGENTS_DEFAULT_FILTER_SETTINGS,
  });
