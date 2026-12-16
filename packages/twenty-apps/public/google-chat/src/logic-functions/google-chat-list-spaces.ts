import { defineLogicFunction } from 'twenty-sdk/define';

import { GOOGLE_CHAT_LIST_SPACES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { readGoogleChatKnownSpaces } from 'src/logic-functions/utils/read-google-chat-known-spaces';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const googleChatListSpacesHandler = async (): Promise<
  | {
      success: true;
      spaces: { spaceName: string; displayName: string | undefined }[];
      count: number;
    }
  | { success: false; error: string }
> => {
  try {
    const spaces = (await readGoogleChatKnownSpaces()).map(
      ({ spaceName, displayName }) => ({ spaceName, displayName }),
    );

    return { success: true, spaces, count: spaces.length };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: GOOGLE_CHAT_LIST_SPACES_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-list-spaces',
  description:
    'List the Google Chat spaces this workspace can post to: the spaces the Twenty app was added to, or mentioned in, by a member of a connected organization.',
  timeoutSeconds: 15,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  workflowActionTriggerSettings: {
    label: 'List Google Chat Spaces',
    icon: 'IconBrandGoogle',
    inputSchema: [],
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          error: { type: 'string' },
          spaces: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                spaceName: { type: 'string' },
                displayName: { type: 'string' },
              },
            },
          },
          count: { type: 'number' },
        },
      },
    ],
  },
  handler: googleChatListSpacesHandler,
});
