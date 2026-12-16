import {
  type DatabaseEventBatchPayload,
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { setPersonTelegramHandle } from 'src/logic-functions/utils/set-person-telegram-handle.util';
import { toTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { type TelegramPersonRecord } from 'src/types/telegram-person-record.type';

// Twenty matches message participants on the exact handle, and messages are stored under the username without @
export const normalizePersonTelegramHandles = async (
  batch: Pick<
    DatabaseEventBatchPayload<
      Pick<
        | ObjectRecordCreateEvent<TelegramPersonRecord>
        | ObjectRecordUpdateEvent<TelegramPersonRecord>,
        'properties'
      >
    >,
    'events'
  >,
): Promise<{ normalizedPersonCount: number }> => {
  const updates = batch.events.flatMap(({ properties: { after } }) => {
    const handle = toTelegramHandle(after?.telegramHandle);

    return isDefined(after) &&
      isDefined(handle) &&
      handle !== after.telegramHandle
      ? [{ personId: after.id, handle }]
      : [];
  });

  for (const update of updates) {
    await setPersonTelegramHandle(update);
  }

  return { normalizedPersonCount: updates.length };
};
