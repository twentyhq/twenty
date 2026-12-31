import { msg } from '@lingui/core/macro';

import { type TriggerTargetDefinition } from '@/triggers/types/TriggerTargetDefinition';

export const AGENT_TRIGGER_TARGET_DEFINITION: TriggerTargetDefinition = {
  routeUnavailableReason: msg`Agents can't answer HTTP requests`,
  wildcardUnavailableReason: msg`Agents need a specific object and event`,
  defaultScheduleType: 'DAYS',
  hasSampleInput: false,
  sectionDescription: msg`When should this agent run on its own`,
  emptyMessage: msg`This agent only runs when a workflow, an app or the API calls it.`,
};
