import { isDefined } from 'twenty-sdk/utils';

import { type InstagramChatPersons } from 'src/logic-functions/types/instagram-chat-persons.type';
import { type InstagramCounterpart } from 'src/logic-functions/types/instagram-counterpart.type';
import { createInstagramPerson } from 'src/logic-functions/utils/create-instagram-person.util';
import { findPersonIdsByInstagramHandle } from 'src/logic-functions/utils/find-person-ids-by-instagram-handle.util';
import { isInstagramContactCreationAllowed } from 'src/logic-functions/utils/is-instagram-contact-creation-allowed.util';
import { splitInstagramUserName } from 'src/logic-functions/utils/split-instagram-user-name.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

const createPersonOrWarn = async ({
  counterpart: { user, handle },
}: {
  counterpart: InstagramCounterpart;
}): Promise<string | undefined> => {
  const name = splitInstagramUserName(user) ?? {
    firstName: formatInstagramHandle(handle),
    lastName: '',
  };

  try {
    return await createInstagramPerson({ ...name, handle });
  } catch (error) {
    console.warn(
      `[instagram] could not create the person for ${handle}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return undefined;
  }
};

export const resolveInstagramChatPersons = async ({
  settings,
  counterparts,
  hasUserSentMessage,
  isGroupChat,
}: {
  settings: InstagramSettings;
  counterparts: InstagramCounterpart[];
  hasUserSentMessage: () => Promise<boolean>;
  isGroupChat: boolean;
}): Promise<InstagramChatPersons | undefined> => {
  const personIdByHandle = new Map<string, string>();
  const unmatchedCounterparts: InstagramCounterpart[] = [];

  for (const counterpart of counterparts) {
    const [personId] = await findPersonIdsByInstagramHandle(counterpart.handle);

    if (isDefined(personId)) {
      personIdByHandle.set(counterpart.handle, personId);
    } else {
      unmatchedCounterparts.push(counterpart);
    }
  }

  const isContactRequired =
    settings.importPolicy === 'CONTACTS_ONLY' ||
    (isGroupChat && settings.importPolicy !== 'SELECTED');

  if (isContactRequired && personIdByHandle.size === 0) {
    return undefined;
  }

  const matchedPersonCount = personIdByHandle.size;

  if (
    unmatchedCounterparts.length === 0 ||
    !isInstagramContactCreationAllowed({
      policy: settings.contactAutoCreationPolicy,
      hasUserSentMessage:
        settings.contactAutoCreationPolicy === 'SENT' &&
        (await hasUserSentMessage()),
    })
  ) {
    return { personIdByHandle, matchedPersonCount, createdPersonCount: 0 };
  }

  let createdPersonCount = 0;

  for (const counterpart of unmatchedCounterparts) {
    const personId = await createPersonOrWarn({ counterpart });

    if (isDefined(personId)) {
      personIdByHandle.set(counterpart.handle, personId);
      createdPersonCount += 1;
    }
  }

  return { personIdByHandle, matchedPersonCount, createdPersonCount };
};
