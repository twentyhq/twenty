import { CoreApiClient } from 'twenty-client-sdk/core';

import { toTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { type TelegramPersonRecord } from 'src/types/telegram-person-record.type';

// `_` is a LIKE wildcard and usernames often contain one
const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, (character) => `\\${character}`);

export const findPersonIdsByTelegramHandle = async (
  handle: string,
): Promise<string[]> => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          or: [
            { telegramHandle: { ilike: escapeLikePattern(handle) } },
            { telegramHandle: { ilike: `@${escapeLikePattern(handle)}` } },
          ],
        },
        first: 50,
      },
      edges: { node: { id: true, telegramHandle: true } },
    },
  });

  return (people?.edges ?? [])
    .map((edge: { node: TelegramPersonRecord }) => edge.node)
    .filter(
      (person: TelegramPersonRecord) =>
        toTelegramHandle(person.telegramHandle) === handle,
    )
    .map((person: TelegramPersonRecord) => person.id);
};
