import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

// Twenty refuses an answer to a turn another app's message started; the add-in answers the rest
export const getOtherAppTurnIds = ({
  messages,
  addinApplicationId,
}: {
  messages: Pick<ExtendedUIMessage, 'role' | 'metadata'>[];
  addinApplicationId: string | null;
}): Set<string> => {
  const promptApplicationIdByTurnId = new Map<string, string | null>();

  for (const { role, metadata } of messages) {
    const turnId = metadata?.turnId;

    if (
      role === 'user' &&
      isDefined(turnId) &&
      !promptApplicationIdByTurnId.has(turnId)
    ) {
      promptApplicationIdByTurnId.set(
        turnId,
        metadata?.senderApplicationId ?? null,
      );
    }
  }

  return new Set(
    [...promptApplicationIdByTurnId]
      .filter(
        ([, applicationId]) =>
          isDefined(applicationId) &&
          isDefined(addinApplicationId) &&
          applicationId !== addinApplicationId,
      )
      .map(([turnId]) => turnId),
  );
};
