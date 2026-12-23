import { isNonEmptyString } from '@sniptt/guards';

import { GoogleChatApiError } from 'src/logic-functions/types/google-chat-api-error';
import { type GoogleChatStreamMessage } from 'src/logic-functions/types/google-chat-stream-message.type';

export const toGoogleChatStreamMessageOrThrow = ({
  operation,
  name,
  nextChunkToken,
}: {
  operation: string;
  name: string | undefined;
  nextChunkToken: string | undefined;
}): GoogleChatStreamMessage => {
  if (!isNonEmptyString(name) || !isNonEmptyString(nextChunkToken)) {
    throw new GoogleChatApiError({
      operation,
      description: 'Google Chat returned no stream to write to',
    });
  }

  return { name, chunkToken: nextChunkToken };
};
