import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const googleChatSendMessageInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    space: {
      type: 'string',
      label: 'Space (name or ID)',
      description:
        'Where to post: the name of the space as shown in Google Chat, or its ID (looks like `spaces/AAQA7xHX9I8`). The Twenty app must have been added to the space first. The List Google Chat Spaces step returns the spaces that can be used.',
    },
    messageText: {
      type: 'string',
      label: 'Message',
      multiline: true,
      description:
        'The message people will read in Google Chat. Supports Google Chat formatting: *bold*, _italic_, ~strikethrough~, `code` and <https://example.com|links>.',
    },
    threadName: {
      type: 'string',
      label: 'Thread',
      description:
        'Optional. Only to reply in a thread: the `threadName` returned by an earlier Send Google Chat Message step. Leave empty to start a new thread.',
    },
  },
  required: ['space', 'messageText'],
  additionalProperties: false,
};
