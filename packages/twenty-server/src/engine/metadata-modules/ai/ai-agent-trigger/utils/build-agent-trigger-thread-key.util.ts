import { v4 } from 'uuid';

import { type RunnableAgentTrigger } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/runnable-agent-trigger.type';

export const buildAgentTriggerThreadKey = (
  trigger: Pick<RunnableAgentTrigger, 'universalIdentifier' | 'conversation'>,
): string =>
  trigger.conversation?.scope === 'TRIGGER'
    ? `trigger:${trigger.universalIdentifier}`
    : `trigger:${trigger.universalIdentifier}:${v4()}`;
