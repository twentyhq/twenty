import { type AgentTrigger } from 'twenty-shared/application';
import { v4 } from 'uuid';

export const buildAgentTriggerThreadKey = (
  trigger: Pick<AgentTrigger, 'id' | 'conversation'>,
): string =>
  trigger.conversation?.scope === 'TRIGGER'
    ? `trigger:${trigger.id}`
    : `trigger:${trigger.id}:${v4()}`;
