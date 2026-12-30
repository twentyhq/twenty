import { CORE_AGENT_FILTER_FIELDS } from '@/object-core/agents/constants/CoreAgentFilterFields';
import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { isMatchingCoreObjectFilterSettings } from '@/object-core/filters/utils/isMatchingCoreObjectFilterSettings';
import { isMatchingCoreObjectTextFilterRule } from '@/object-core/filters/utils/isMatchingCoreObjectTextFilterRule';
import { type FilterSettings } from '@/workflow/workflow-steps/filters/types/FilterSettings';

export const isCoreAgentMatchingFilterSettings = ({
  agent,
  filterSettings,
}: {
  agent: Pick<CoreAgent, 'label' | 'isSystem'>;
  filterSettings: FilterSettings;
}): boolean =>
  isMatchingCoreObjectFilterSettings({
    filterSettings,
    filterFields: CORE_AGENT_FILTER_FIELDS,
    isMatchingRule: (stepFilter) =>
      stepFilter.stepOutputKey === 'IS_SYSTEM'
        ? agent.isSystem === (stepFilter.value === 'true')
        : isMatchingCoreObjectTextFilterRule({ text: agent.label, stepFilter }),
  });
