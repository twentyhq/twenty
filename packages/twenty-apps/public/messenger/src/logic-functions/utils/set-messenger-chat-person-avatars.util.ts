import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { setMissingMessengerPersonAvatars } from 'src/logic-functions/utils/set-missing-messenger-person-avatars.util';

export const setMessengerChatPersonAvatars = ({
  counterparts,
  personIdByHandle,
  deadlineAtMs,
}: {
  counterparts: MessengerCounterpart[];
  personIdByHandle: Map<string, string>;
  deadlineAtMs: number;
}): Promise<void> =>
  setMissingMessengerPersonAvatars({
    avatars: counterparts.flatMap(({ user, handle }) => {
      const personId = personIdByHandle.get(handle);

      return isDefined(personId) && isNonEmptyString(user.public_picture_url)
        ? [{ personId, pictureUrl: user.public_picture_url }]
        : [];
    }),
    deadlineAtMs,
  });
