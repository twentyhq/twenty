import { defineLogicFunction } from 'twenty-sdk/define';
import { jsonSchemaToInputSchema } from 'twenty-sdk/logic-function';

import { TEAMS_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/features/chat/constants/universal-identifiers';
import { teamsPostMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-message-handler';
import { teamsPostMessageInputSchema } from 'src/features/chat/logic-functions/schemas/teams-post-message-input.schema';

export default defineLogicFunction({
  universalIdentifier: TEAMS_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'teams-post-message',
  description:
    'Send a Microsoft Teams message branded as Twenty, either as a direct chat to a workspace member or to a conversation id directly (for example a channel). For a member, they must have installed or messaged the Teams bot. Use it to notify the owner or assignee of a record.',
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
