import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { jsonSchemaToInputSchema, kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_DELETE_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { googleChatDeleteMessageInputSchema } from 'src/logic-functions/schemas/google-chat-delete-message-input.schema';
import { type GoogleChatMessageStepResult } from 'src/logic-functions/types/google-chat-message-step-result.type';
import { buildGoogleChatSentMessageKvKey } from 'src/logic-functions/utils/build-google-chat-sent-message-kv-key';
import { deleteGoogleChatMessage } from 'src/logic-functions/utils/delete-google-chat-message';
import { getReachableGoogleChatMessageAccessTokenOrThrow } from 'src/logic-functions/utils/get-reachable-google-chat-message-access-token-or-throw';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatDeleteMessageHandler = async ({
  messageName,
}: {
  messageName: string;
}): Promise<GoogleChatMessageStepResult> => {
  if (!isNonEmptyString(messageName)) {
    return { success: false, error: 'A message is required.' };
  }

  try {
    await deleteGoogleChatMessage({
      accessToken:
        await getReachableGoogleChatMessageAccessTokenOrThrow(messageName),
      messageName,
    });
    await kv
      .delete(buildGoogleChatSentMessageKvKey(messageName))
      .catch((error: unknown) =>
        console.warn('[google-chat] could not forget the sent message', error),
      );

    return { success: true, messageName };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_DELETE_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-delete-message',
  description:
    'Delete a message the Twenty app sent to a Google Chat space, using the message returned by a Send Google Chat Message step.',
  timeoutSeconds: 30,
  toolTriggerSettings: {
    inputSchema: googleChatDeleteMessageInputSchema,
  },
  workflowActionTriggerSettings: {
    label: 'Delete Google Chat Message',
    icon: 'IconBrandGoogle',
    inputSchema: jsonSchemaToInputSchema(googleChatDeleteMessageInputSchema),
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
  handler: googleChatDeleteMessageHandler,
});
