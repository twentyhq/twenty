import { createCoreObjectFilterSettingsState } from '@/object-core/filters/utils/createCoreObjectFilterSettingsState';
import { CORE_WORKFLOWS_DEFAULT_FILTER_SETTINGS } from '@/object-core/workflows/constants/CoreWorkflowsDefaultFilterSettings';

export const coreWorkflowsFilterSettingsState =
  createCoreObjectFilterSettingsState({
    // Renamed so filters saved before the IS_SYSTEM default rule are dropped
    key: 'coreWorkflowsFilterSettingsWithSystemRuleState',
    defaultValue: CORE_WORKFLOWS_DEFAULT_FILTER_SETTINGS,
  });
