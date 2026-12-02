import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

// Twenty lets a request be answered only from the app whose message started its turn.
// The add-in signs in as an app, so it can answer turns started by an app's message, never
// those started in Twenty itself, such as Inbox signals.
export const getAddinAnswerableTurnIds = (
  messages: Pick<ExtendedUIMessage, 'role' | 'metadata'>[],
): Set<string> => {
  const promptByTurnId = new Map<string, boolean>();

  for (const { role, metadata } of messages) {
    const turnId = metadata?.turnId;

    if (role === 'user' && isDefined(turnId) && !promptByTurnId.has(turnId)) {
      promptByTurnId.set(turnId, isDefined(metadata?.senderApplicationId));
    }
  }

  return new Set(
    [...promptByTurnId]
      .filter(([, isAppPrompt]) => isAppPrompt)
      .map(([turnId]) => turnId),
  );
};
