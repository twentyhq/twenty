import { useState } from 'react';
import { RestApiClient } from 'twenty-client-sdk/rest';

import { GOOGLE_CHAT_USER_LINKS_REMOVE_ROUTE_PATH } from 'src/logic-functions/constants/google-chat-user-links-route-path';
import { type GoogleChatUserLinkActionResult } from 'src/logic-functions/types/google-chat-user-link-action-result.type';

export const useRemoveGoogleChatUserLink = () => {
  const [removingLinkId, setRemovingLinkId] = useState<string | undefined>(
    undefined,
  );

  const removeGoogleChatUserLink = async (id: string): Promise<boolean> => {
    setRemovingLinkId(id);

    try {
      const result =
        await new RestApiClient().post<GoogleChatUserLinkActionResult>(
          `/s${GOOGLE_CHAT_USER_LINKS_REMOVE_ROUTE_PATH}`,
          { id },
        );

      return result.success;
    } catch (error) {
      console.error('[google-chat] could not disconnect the account', error);

      return false;
    } finally {
      setRemovingLinkId(undefined);
    }
  };

  return { removeGoogleChatUserLink, removingLinkId };
};
