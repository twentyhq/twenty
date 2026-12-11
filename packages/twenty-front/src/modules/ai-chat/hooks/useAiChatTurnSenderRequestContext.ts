import { useCallback } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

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
      if (!isDefined(turnId)) {
        return undefined;
      }

      const senderApplicationId = messages.find(
        (message) =>
          message.role === 'user' && message.metadata?.turnId === turnId,
      )?.metadata?.senderApplicationId;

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
