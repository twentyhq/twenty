import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const teamsPostChannelMessageInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    channelLink: {
      type: 'string',
      label: 'Channel link',
      description:
        'The Teams channel to post in. In Teams, open the channel\'s "More options" menu, choose "Get link to channel", then copy the link and paste it here. A channel ID (it starts with 19: and ends with @thread.tacv2) also works when this workspace is connected to a single Microsoft organization. The Twenty app must be added to the team that owns the channel.',
    },
    messageText: {
      type: 'string',
      label: 'Message',
      multiline: true,
      description:
        'The message to post. It starts a new post in the channel, sent by the Twenty bot. Supports Markdown by default (bold, lists, links, fenced code).',
    },
    messageFormat: {
      type: 'string',
      label: 'Message format',
      enum: ['plain', 'markdown'],
      description:
        'Optional. `markdown` (default): render `messageText` as Markdown. `plain`: send the text as-is with no Markdown formatting.',
    },
  },
  required: ['channelLink', 'messageText'],
  additionalProperties: false,
};
