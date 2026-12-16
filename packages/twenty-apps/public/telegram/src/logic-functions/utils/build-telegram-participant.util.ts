import { type IngestMessageParticipant } from 'twenty-sdk/logic-function';

import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';

export const buildTelegramParticipant = ({
  role,
  counterpart: { user, handle },
}: {
  role: IngestMessageParticipant['role'];
  counterpart: TelegramCounterpart;
}): IngestMessageParticipant => ({
  role,
  handle,
  displayName: getTelegramUserName(user) || undefined,
});
