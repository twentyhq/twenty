import { defineLogicFunction } from 'twenty-sdk/define';
import { jsonSchemaToInputSchema } from 'twenty-sdk/logic-function';

import { TEAMS_POST_CHANNEL_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/features/chat/constants/universal-identifiers';
import { teamsPostChannelMessageHandler } from 'src/features/chat/logic-functions/handlers/teams-post-channel-message-handler';
import { teamsPostChannelMessageInputSchema } from 'src/features/chat/logic-functions/schemas/teams-post-channel-message-input.schema';

export default defineLogicFunction({
  universalIdentifier: TEAMS_POST_CHANNEL_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'teams-post-channel-message',
  description:
    'Post a message in a Microsoft Teams channel, sent by the Twenty bot. Takes the channel link from Teams. The Twenty app must be added to the team that owns the channel. Use it to share updates such as new deals with a team.',
  timeoutSeconds: 30,
  toolTriggerSettings: {
    inputSchema: teamsPostChannelMessageInputSchema,
  },
  workflowActionTriggerSettings: {
    label: 'Post to Teams Channel',
    icon: 'IconBrandTeams',
    inputSchema: jsonSchemaToInputSchema(teamsPostChannelMessageInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          messageId: { type: 'string' },
          conversationId: { type: 'string' },
          error: { type: 'string' },
        },
      },
    ],
  },
  handler: teamsPostChannelMessageHandler,
});
