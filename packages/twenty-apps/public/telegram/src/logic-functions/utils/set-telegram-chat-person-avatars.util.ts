import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { setMissingTelegramPersonAvatars } from 'src/logic-functions/utils/set-missing-telegram-person-avatars.util';

export const setTelegramChatPersonAvatars = ({
  counterparts,
  personIdByHandle,
  deadlineAtMs,
}: {
  counterparts: TelegramCounterpart[];
  personIdByHandle: Map<string, string>;
  deadlineAtMs: number;
}): Promise<void> =>
  setMissingTelegramPersonAvatars({
    avatars: counterparts.flatMap(({ user, handle }) => {
      const personId = personIdByHandle.get(handle);

      return isDefined(personId) && isNonEmptyString(user.public_picture_url)
        ? [{ personId, pictureUrl: user.public_picture_url }]
        : [];
    }),
    deadlineAtMs,
  });
