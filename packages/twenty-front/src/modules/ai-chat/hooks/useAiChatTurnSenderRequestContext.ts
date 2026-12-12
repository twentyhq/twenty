import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatTurnSenderApplicationId } from '@/ai-chat/utils/getAiChatTurnSenderApplicationId';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';

export const useAiChatTurnSenderRequestContext = () => {
  const { loadFrontComponentApplicationTokenPair } =
    useFrontComponentApplicationTokenPair();

  const getAiChatTurnSenderRequestContext = useCallback(
    async (args: Parameters<typeof getAiChatTurnSenderApplicationId>[0]) => {
      const senderApplicationId = getAiChatTurnSenderApplicationId(args);

      if (!isDefined(senderApplicationId)) {
        return undefined;
      }

      const { applicationAccessToken } =
        await loadFrontComponentApplicationTokenPair(senderApplicationId);

      return {
        headers: { Authorization: `Bearer ${applicationAccessToken.token}` },
      };
    },
    [loadFrontComponentApplicationTokenPair],
  );

  return { getAiChatTurnSenderRequestContext };
};
