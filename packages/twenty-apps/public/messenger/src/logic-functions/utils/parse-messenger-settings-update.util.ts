import { isArray, isNonEmptyString, isObject, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import {
  MESSENGER_SELECTED_CHAT_NAME_MAX_LENGTH,
  MESSENGER_SELECTED_CHATS_MAX_COUNT,
} from 'src/constants/messenger-settings.constant';
import { type MessengerContactAutoCreationPolicy } from 'src/types/messenger-contact-auto-creation-policy.type';
import { type MessengerImportPolicy } from 'src/types/messenger-import-policy.type';
import { type MessengerSelectedChat } from 'src/types/messenger-selected-chat.type';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { type MessengerVisibility } from 'src/types/messenger-visibility.type';

const IMPORT_POLICIES: MessengerImportPolicy[] = [
  'ALL',
  'CONTACTS_ONLY',
  'SELECTED',
];

const CONTACT_AUTO_CREATION_POLICIES: MessengerContactAutoCreationPolicy[] = [
  'SENT_AND_RECEIVED',
  'SENT',
  'NONE',
];

const VISIBILITIES: MessengerVisibility[] = ['SHARE_EVERYTHING', 'METADATA'];

const isOneOf = <TValue extends string | number>(
  values: readonly TValue[],
  value: unknown,
): value is TValue => values.some((candidate) => candidate === value);

const parseSelectedChats = (
  value: unknown,
): MessengerSelectedChat[] | undefined => {
  if (!isArray(value) || value.length > MESSENGER_SELECTED_CHATS_MAX_COUNT) {
    return undefined;
  }

  const selectedChatById = new Map<string, MessengerSelectedChat>();

  for (const chat of value) {
    if (!isObject(chat) || !('id' in chat) || !isNonEmptyString(chat.id)) {
      return undefined;
    }

    selectedChatById.set(chat.id, {
      id: chat.id,
      name:
        'name' in chat && isString(chat.name)
          ? chat.name.slice(0, MESSENGER_SELECTED_CHAT_NAME_MAX_LENGTH)
          : '',
    });
  }

  return [...selectedChatById.values()];
};

export const parseMessengerSettingsUpdate = (
  body: Record<string, unknown> | null | undefined,
): Partial<MessengerSettings> & { visibility?: MessengerVisibility } => {
  const update: Partial<MessengerSettings> & {
    visibility?: MessengerVisibility;
  } = {};

  if (isOneOf(IMPORT_POLICIES, body?.importPolicy)) {
    update.importPolicy = body.importPolicy;
  }

  const selectedChats = parseSelectedChats(body?.selectedChats);

  if (isDefined(selectedChats)) {
    update.selectedChats = selectedChats;
  }

  if (
    isOneOf(CONTACT_AUTO_CREATION_POLICIES, body?.contactAutoCreationPolicy)
  ) {
    update.contactAutoCreationPolicy = body.contactAutoCreationPolicy;
  }

  if (isOneOf(VISIBILITIES, body?.visibility)) {
    update.visibility = body.visibility;
  }

  return update;
};
