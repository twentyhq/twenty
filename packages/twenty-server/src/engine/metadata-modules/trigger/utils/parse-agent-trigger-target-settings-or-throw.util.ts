import { isNonEmptyString } from '@sniptt/guards';
import {
  AGENT_TRIGGER_CONVERSATION_SCOPES,
  type AgentTriggerTargetSettings,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { throwInvalidTriggerInput } from 'src/engine/metadata-modules/trigger/utils/throw-invalid-trigger-input.util';

const agentTriggerTargetSettingsSchema = z.strictObject({
  instructions: z.string().nullish(),
  conversation: z
    .strictObject({ scope: z.enum(AGENT_TRIGGER_CONVERSATION_SCOPES) })
    .nullish(),
});

export const parseAgentTriggerTargetSettingsOrThrow = (
  targetSettings: unknown,
): AgentTriggerTargetSettings => {
  const parsing = agentTriggerTargetSettingsSchema.safeParse(
    targetSettings ?? {},
  );

  if (!parsing.success) {
    return throwInvalidTriggerInput(
      `Invalid target settings of a trigger that starts an agent: ${z.prettifyError(parsing.error)}`,
    );
  }

  const { instructions, conversation } = parsing.data;

  return {
    instructions: isNonEmptyString(instructions) ? instructions : null,
    ...(isDefined(conversation) && { conversation }),
  };
};
