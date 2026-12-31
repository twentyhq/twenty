import { msg } from '@lingui/core/macro';

import { type TriggerTargetDefinition } from '@/triggers/types/TriggerTargetDefinition';

export const LOGIC_FUNCTION_TRIGGER_TARGET_DEFINITION: TriggerTargetDefinition =
  {
    routeUnavailableReason: null,
    wildcardUnavailableReason: null,
    defaultScheduleType: 'HOURS',
    hasSampleInput: true,
    sectionDescription: msg`When should this function run on its own`,
    emptyMessage: msg`This function only runs when a workflow, an agent, an app or a test calls it.`,
  };
