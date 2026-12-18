import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { jsonSchemaToInputSchema } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_UPDATE_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { googleChatUpdateMessageInputSchema } from 'src/logic-functions/schemas/google-chat-update-message-input.schema';
import { type GoogleChatMessageStepResult } from 'src/logic-functions/types/google-chat-message-step-result.type';
import { updateGoogleChatMessage } from 'src/logic-functions/utils/update-google-chat-message';
import { getReachableGoogleChatMessageAccessTokenOrThrow } from 'src/logic-functions/utils/get-reachable-google-chat-message-access-token-or-throw';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatUpdateMessageHandler = async ({
  messageName,
  messageText,
}: {
  messageName: string;
  messageText: string;
}): Promise<GoogleChatMessageStepResult> => {
  if (!isNonEmptyString(messageName) || !isNonEmptyString(messageText)) {
    return {
      success: false,
      error: 'A message and its new text are required.',
    };
  }

  try {
    await updateGoogleChatMessage({
      accessToken:
        await getReachableGoogleChatMessageAccessTokenOrThrow(messageName),
      messageName,
      text: messageText,
    });

    return { success: true, messageName };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_UPDATE_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-update-message',
  description:
    'Replace the text of a message the Twenty app sent to a Google Chat space, using the message returned by a Send Google Chat Message step.',
  timeoutSeconds: 30,
  toolTriggerSettings: {
    inputSchema: googleChatUpdateMessageInputSchema,
  },
  workflowActionTriggerSettings: {
    label: 'Update Google Chat Message',
    icon: 'IconBrandGoogle',
    inputSchema: jsonSchemaToInputSchema(googleChatUpdateMessageInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          messageName: { type: 'string' },
        },
      },
    ],
  },
  handler: googleChatUpdateMessageHandler,
});
