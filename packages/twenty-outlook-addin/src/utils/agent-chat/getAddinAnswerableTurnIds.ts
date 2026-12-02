import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

// Twenty lets a request be answered only from the app whose message started its turn,
// so the add-in can answer the turns its own messages started and no others
export const getAddinAnswerableTurnIds = ({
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
          isDefined(addinApplicationId) && applicationId === addinApplicationId,
      )
      .map(([turnId]) => turnId),
  );
};
