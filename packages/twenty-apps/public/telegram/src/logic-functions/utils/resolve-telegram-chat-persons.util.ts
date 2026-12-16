import { isDefined } from 'twenty-sdk/utils';

import { type TelegramChatPersons } from 'src/logic-functions/types/telegram-chat-persons.type';
import { type TelegramCounterpart } from 'src/logic-functions/types/telegram-counterpart.type';
import { createTelegramPerson } from 'src/logic-functions/utils/create-telegram-person.util';
import { findPersonIdByTelegramUserName } from 'src/logic-functions/utils/find-person-id-by-telegram-user-name.util';
import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { findPersonIdsByTelegramHandle } from 'src/logic-functions/utils/find-person-ids-by-telegram-handle.util';
import { isTelegramContactCreationAllowed } from 'src/logic-functions/utils/is-telegram-contact-creation-allowed.util';
import { setPersonTelegramHandle } from 'src/logic-functions/utils/set-person-telegram-handle.util';
import { splitTelegramUserName } from 'src/logic-functions/utils/split-telegram-user-name.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';

const createPersonOrWarn = async ({
  counterpart: { user, handle },
  isGroupChat,
}: {
  counterpart: TelegramCounterpart;
  isGroupChat: boolean;
}): Promise<string | undefined> => {
  // Group members are all imported, so one Telegram only knows by number is named after it
  const name =
    splitTelegramUserName(user) ??
    (isGroupChat ? { firstName: handle, lastName: '' } : undefined);

  if (!isDefined(name)) {
    return undefined;
  }

  try {
    return await createTelegramPerson({ ...name, handle });
  } catch (error) {
    console.warn(
      `[telegram] could not create the person for ${handle}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return undefined;
  }
};

// A person imported before setting a username is stored under their numeric user id
const findPersonByUserIdAndLinkHandle = async ({
  user,
  handle,
}: TelegramCounterpart): Promise<string | undefined> => {
  const userIdHandle = getTelegramHandle({ id: user.id });

  if (!isDefined(userIdHandle) || userIdHandle === handle) {
    return undefined;
  }

  const [personId] = await findPersonIdsByTelegramHandle(userIdHandle);

  if (!isDefined(personId)) {
    return undefined;
  }

  await setPersonTelegramHandle({ personId, handle });

  console.log(
    `[telegram] person ${personId} moved from user id ${userIdHandle} to ${handle}`,
  );

  return personId;
};

// Saving the handle lets the server match this person on every later message
const findPersonByNameAndLinkHandle = async ({
  user,
  handle,
}: TelegramCounterpart): Promise<string | undefined> => {
  const personId = await findPersonIdByTelegramUserName(user);

  if (!isDefined(personId)) {
    return undefined;
  }

  await setPersonTelegramHandle({ personId, handle });

  console.log(`[telegram] matched person ${personId} to ${handle} by name`);

  return personId;
};

export const resolveTelegramChatPersons = async ({
  settings,
  counterparts,
  hasUserSentMessage,
  isGroupChat,
}: {
  settings: TelegramSettings;
  counterparts: TelegramCounterpart[];
  hasUserSentMessage: () => Promise<boolean>;
  isGroupChat: boolean;
}): Promise<TelegramChatPersons | undefined> => {
  const personIdByHandle = new Map<string, string>();
  const unmatchedCounterparts: TelegramCounterpart[] = [];

  for (const counterpart of counterparts) {
    const personId =
      (await findPersonIdsByTelegramHandle(counterpart.handle))[0] ??
      (await findPersonByUserIdAndLinkHandle(counterpart)) ??
      // A name only identifies the one other person of a 1:1 chat, never a group member
      (isGroupChat
        ? undefined
        : await findPersonByNameAndLinkHandle(counterpart));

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
    !isTelegramContactCreationAllowed({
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
    const personId = await createPersonOrWarn({ counterpart, isGroupChat });

    if (isDefined(personId)) {
      personIdByHandle.set(counterpart.handle, personId);
      createdPersonCount += 1;
    }
  }

  return { personIdByHandle, matchedPersonCount, createdPersonCount };
};
