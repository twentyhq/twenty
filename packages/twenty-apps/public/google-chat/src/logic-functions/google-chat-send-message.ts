import { randomBytes } from 'node:crypto';

import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { jsonSchemaToInputSchema } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { googleChatSendMessageInputSchema } from 'src/logic-functions/schemas/google-chat-send-message-input.schema';
import { type GoogleChatSendMessageInput } from 'src/logic-functions/types/google-chat-send-message-input.type';
import { type GoogleChatSendMessageResult } from 'src/logic-functions/types/google-chat-send-message-result.type';
import { buildGoogleChatMessageIdPrefix } from 'src/logic-functions/utils/build-google-chat-message-id-prefix';
import { createGoogleChatMessage } from 'src/logic-functions/utils/create-google-chat-message';
import { findGoogleChatKnownSpace } from 'src/logic-functions/utils/find-google-chat-known-space';
import { getGoogleChatAccessTokenOrThrow } from 'src/logic-functions/utils/get-google-chat-access-token-or-throw';
import { getGoogleChatCredentialsOrThrow } from 'src/logic-functions/utils/get-google-chat-credentials-or-throw';
import { getOrCreateGoogleChatMessageTag } from 'src/logic-functions/utils/get-or-create-google-chat-message-tag';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatSendMessageHandler = async ({
  space,
  messageText,
  threadName,
}: GoogleChatSendMessageInput): Promise<GoogleChatSendMessageResult> => {
  if (!isNonEmptyString(space) || !isNonEmptyString(messageText)) {
    return { success: false, error: 'A space and a message are required.' };
  }

  try {
    // The service account can post in any space the app was added to, on any workspace's behalf, so a workspace only reaches the spaces its own members brought the app into
    const knownSpace = findGoogleChatKnownSpace({
      knownSpaces: await readGoogleChatKnownSpaces(),
      space,
    });

    if (!isDefined(knownSpace)) {
      return {
        success: false,
        error: `No space matches "${space}". Add the Twenty app to the space in Google Chat, or mention it there once, then try again. If several spaces share this name, use the space ID.`,
      };
    }

    // The ID carries this workspace's tag, which is how the update and delete steps recognise the messages it sent
    const messageId = `${buildGoogleChatMessageIdPrefix(
      await getOrCreateGoogleChatMessageTag(),
    )}${randomBytes(16).toString('hex')}`;

    const message = await createGoogleChatMessage({
      accessToken: await getGoogleChatAccessTokenOrThrow(
        getGoogleChatCredentialsOrThrow(),
      ),
      replyTarget: {
        spaceName: knownSpace.spaceName,
        threadName: isNonEmptyString(threadName) ? threadName : undefined,
      },
      text: messageText,
      messageId,
    });

    return {
      success: true,
      spaceName: knownSpace.spaceName,
      messageName: `${knownSpace.spaceName}/messages/${messageId}`,
      threadName: message.thread?.name,
    };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-send-message',
  description:
    'Send a message to a Google Chat space as the Twenty app. Optionally reply in an existing thread using the thread returned by a previous step. Only spaces the app was added to by a member of a connected organization can be used.',
  timeoutSeconds: 30,
  toolTriggerSettings: {
    inputSchema: googleChatSendMessageInputSchema,
  },
  workflowActionTriggerSettings: {
    label: 'Send Google Chat Message',
    icon: 'IconBrandGoogle',
    inputSchema: jsonSchemaToInputSchema(googleChatSendMessageInputSchema),
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          spaceName: { type: 'string' },
          messageName: { type: 'string' },
          threadName: { type: 'string' },
        },
      },
    ],
  },
  handler: googleChatSendMessageHandler,
});
