import { type z } from 'zod';

import { type agentTriggerPromptDetailsSchema } from '@/ai/schemas/internal/agent-trigger-prompt-details-schema';

export type AgentTriggerPromptDetails = z.infer<
  typeof agentTriggerPromptDetailsSchema
>;
