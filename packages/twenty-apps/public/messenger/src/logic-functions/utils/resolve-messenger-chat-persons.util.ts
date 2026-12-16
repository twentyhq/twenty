import { isDefined } from 'twenty-sdk/utils';

import { type MessengerChatPersons } from 'src/logic-functions/types/messenger-chat-persons.type';
import { type MessengerCounterpart } from 'src/logic-functions/types/messenger-counterpart.type';
import { createMessengerPerson } from 'src/logic-functions/utils/create-messenger-person.util';
import { findPersonIdByMessengerUserName } from 'src/logic-functions/utils/find-person-id-by-messenger-user-name.util';
import { findPersonIdsByMessengerHandle } from 'src/logic-functions/utils/find-person-ids-by-messenger-handle.util';
import { isMessengerContactCreationAllowed } from 'src/logic-functions/utils/is-messenger-contact-creation-allowed.util';
import { setPersonMessengerProfile } from 'src/logic-functions/utils/set-person-messenger-profile.util';
import { splitMessengerUserName } from 'src/logic-functions/utils/split-messenger-user-name.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

const createPersonOrWarn = async ({
  counterpart: { user, handle },
}: {
  counterpart: MessengerCounterpart;
}): Promise<string | undefined> => {
  const name = splitMessengerUserName(user) ?? {
    firstName: formatMessengerHandle(handle),
    lastName: '',
  };

  try {
    return await createMessengerPerson({ ...name, handle });
  } catch (error) {
    console.warn(
      `[messenger] could not create the person for ${handle}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return undefined;
  }
};

// Saving the profile lets the server match this person on every later message
const findPersonByNameAndLinkProfile = async ({
  user,
  handle,
}: MessengerCounterpart): Promise<string | undefined> => {
  const personId = await findPersonIdByMessengerUserName(user);

  if (!isDefined(personId)) {
    return undefined;
  }

  await setPersonMessengerProfile({ personId, handle });

  console.log(`[messenger] matched person ${personId} to ${handle} by name`);

  return personId;
};

export const resolveMessengerChatPersons = async ({
  settings,
  counterparts,
  hasUserSentMessage,
  isGroupChat,
}: {
  settings: MessengerSettings;
  counterparts: MessengerCounterpart[];
  hasUserSentMessage: () => Promise<boolean>;
  isGroupChat: boolean;
}): Promise<MessengerChatPersons | undefined> => {
  const personIdByHandle = new Map<string, string>();
  const unmatchedCounterparts: MessengerCounterpart[] = [];

  for (const counterpart of counterparts) {
    const personId =
      (await findPersonIdsByMessengerHandle(counterpart.handle))[0] ??
      (await findPersonByNameAndLinkProfile(counterpart));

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
    !isMessengerContactCreationAllowed({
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
