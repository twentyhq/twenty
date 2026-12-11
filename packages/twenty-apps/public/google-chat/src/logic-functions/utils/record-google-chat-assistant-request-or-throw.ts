import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { createGoogleChatAssistantRequestOrThrow } from 'src/logic-functions/data/create-google-chat-assistant-request-or-throw';
import { findGoogleChatAssistantRequestId } from 'src/logic-functions/data/find-google-chat-assistant-request-id';
import { buildGoogleChatAssistantRequestName } from 'src/logic-functions/utils/build-google-chat-assistant-request-name';
import { isDuplicateRecordError } from 'src/logic-functions/utils/is-duplicate-record-error';

export const recordGoogleChatAssistantRequestOrThrow = async ({
  client,
  googleChatSpaceName,
  googleChatMessageName,
  googleChatUserId,
  workspaceMemberId,
  requestText,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  googleChatSpaceName: string;
  googleChatMessageName: string;
  googleChatUserId: string;
  workspaceMemberId: string;
  requestText: string;
}): Promise<string> => {
  try {
    return await createGoogleChatAssistantRequestOrThrow({
      client,
      name: buildGoogleChatAssistantRequestName(requestText),
      googleChatSpaceName,
      googleChatMessageName,
      googleChatUserId,
      workspaceMemberId,
      requestText,
    });
  } catch (error) {
    if (!isDuplicateRecordError(error)) {
      throw error;
    }

    const existingRequestId = await findGoogleChatAssistantRequestId({
      client,
      googleChatSpaceName,
      googleChatMessageName,
    });

    if (!isDefined(existingRequestId)) {
      throw error;
    }

    return existingRequestId;
  }
};
