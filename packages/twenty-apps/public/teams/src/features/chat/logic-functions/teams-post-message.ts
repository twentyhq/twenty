import { defineLogicFunction } from 'twenty-sdk/define';

import { TEAMS_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/features/chat/constants/universal-identifiers';
import { teamsPostMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-message-handler';
import { teamsPostMessageInputSchema } from 'src/features/chat/logic-functions/schemas/teams-post-message-input.schema';
import { jsonSchemaToInputSchema } from 'src/features/chat/logic-functions/utils/json-schema-to-input-schema';

export default defineLogicFunction({
  universalIdentifier: TEAMS_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'teams-post-message',
  description:
    'Send a direct Microsoft Teams message to a workspace member, branded as Twenty. The member must have already messaged the Teams bot. Use it to notify the owner or assignee of a record.',
  timeoutSeconds: 30,
  toolTriggerSettings: {
    inputSchema: teamsPostMessageInputSchema,
  },
  workflowActionTriggerSettings: {
    label: 'Send Teams Message',
    icon: 'IconBrandTeams',
    inputSchema: jsonSchemaToInputSchema(teamsPostMessageInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          messageId: { type: 'string' },
          error: { type: 'string' },
        },
      },
    ],
  },
  handler: teamsPostMessageHandler,
});
