import { useCallback } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { getAiChatTurnSenderApplicationId } from '@/ai-chat/utils/getAiChatTurnSenderApplicationId';
import { buildAiChatApplicationRequestContext } from '@/ai-chat/utils/buildAiChatApplicationRequestContext';
import { useFrontComponentApplicationTokenPair } from '@/front-components/hooks/useFrontComponentApplicationTokenPair';

export const useAiChatTurnSenderRequestContext = () => {
  const { loadFrontComponentApplicationTokenPair } =
    useFrontComponentApplicationTokenPair();

  const getAiChatTurnSenderRequestContext = useCallback(
    async ({
      messages,
      turnId,
    }: {
      messages: ExtendedUIMessage[];
      turnId: string | null | undefined;
    }) => {
      const senderApplicationId = getAiChatTurnSenderApplicationId({
        messages,
        turnId,
      });

      if (!isDefined(senderApplicationId)) {
        return undefined;
      }

      const { applicationAccessToken } =
        await loadFrontComponentApplicationTokenPair(senderApplicationId);

      return buildAiChatApplicationRequestContext(applicationAccessToken.token);
    },
    [loadFrontComponentApplicationTokenPair],
  );

  return { getAiChatTurnSenderRequestContext };
};
