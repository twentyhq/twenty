import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const teamsPostMessageInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    workspaceMemberId: {
      type: 'string',
      label: 'Workspace member',
      description:
        'The workspace member to notify. The bot sends a direct ("personal") Teams chat message to this member, branded as Twenty. The member must have installed or messaged the Twenty bot in Teams at least once, otherwise there is no personal chat the bot can reach them in. Use this to notify the owner or assignee of a record from a workflow. Provide either this or conversationId, not both.',
    },
    conversationId: {
      type: 'string',
      label: 'Conversation ID',
      description:
        'A Microsoft Teams conversation id to post to directly, for example a channel thread the bot is a member of. The service URL is resolved from this workspace Teams connection. Provide either this or workspaceMemberId, not both.',
    },
    messageText: {
      type: 'string',
      label: 'Message',
      multiline: true,
      description:
        'The message the member will read in Teams. Supports Markdown by default (bold, lists, links, fenced code).',
    },
    messageFormat: {
      type: 'string',
      label: 'Message format',
      enum: ['plain', 'markdown'],
      description:
        'Optional. `markdown` (default): render `messageText` as Markdown. `plain`: send the text as-is with no Markdown formatting.',
    },
  },
  required: ['messageText'],
  additionalProperties: false,
};
