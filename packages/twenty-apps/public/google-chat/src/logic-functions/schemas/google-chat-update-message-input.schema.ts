import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const googleChatUpdateMessageInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    messageName: {
      type: 'string',
      label: 'Message',
      description:
        'Which message to edit: the `messageName` returned by a Send Google Chat Message step. The app can only edit its own messages.',
    },
    messageText: {
      type: 'string',
      label: 'New message',
      multiline: true,
      description:
        'The text that replaces the message. Supports Google Chat formatting: *bold*, _italic_, ~strikethrough~, `code` and <https://example.com|links>.',
    },
  },
  required: ['messageName', 'messageText'],
  additionalProperties: false,
};
