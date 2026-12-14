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
      untilMessageId,
    }: {
      messages: ExtendedUIMessage[];
      untilMessageId?: string;
    }) => {
      const untilIndex = isDefined(untilMessageId)
        ? messages.findIndex((message) => message.id === untilMessageId)
        : messages.length - 1;

      const senderApplicationId = messages
        .slice(0, untilIndex + 1)
        .findLast(
          (message) => message.role === 'user' && message.status !== 'queued',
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
