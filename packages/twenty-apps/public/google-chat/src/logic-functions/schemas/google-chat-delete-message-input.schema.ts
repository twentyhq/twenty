import { type InputJsonSchema } from 'twenty-sdk/logic-function';

export const googleChatDeleteMessageInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    messageName: {
      type: 'string',
      label: 'Message',
      description:
        'Which message to remove: the `messageName` returned by a Send Google Chat Message step. The app can only delete its own messages.',
    },
  },
  required: ['messageName'],
  additionalProperties: false,
};
