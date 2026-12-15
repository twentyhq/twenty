import { isArray, isNonEmptyString, isObject, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/telegram-selected-chat-name-max-length.constant';
import { TELEGRAM_SELECTED_CHATS_MAX_COUNT } from 'src/constants/telegram-selected-chats-max-count.constant';
import { type TelegramContactAutoCreationPolicy } from 'src/types/telegram-contact-auto-creation-policy.type';
import { type TelegramImportPolicy } from 'src/types/telegram-import-policy.type';
import { type TelegramSelectedChat } from 'src/types/telegram-selected-chat.type';
import { type TelegramSettings } from 'src/types/telegram-settings.type';
import { type TelegramVisibility } from 'src/types/telegram-visibility.type';

const IMPORT_POLICIES: TelegramImportPolicy[] = [
  'ALL',
  'CONTACTS_ONLY',
  'SELECTED',
];

const CONTACT_AUTO_CREATION_POLICIES: TelegramContactAutoCreationPolicy[] = [
  'SENT_AND_RECEIVED',
  'SENT',
  'NONE',
];

const VISIBILITIES: TelegramVisibility[] = ['SHARE_EVERYTHING', 'METADATA'];

const isOneOf = <TValue extends string | number>(
  values: readonly TValue[],
  value: unknown,
): value is TValue => values.some((candidate) => candidate === value);

const parseSelectedChats = (
  value: unknown,
): TelegramSelectedChat[] | undefined => {
  if (!isArray(value) || value.length > TELEGRAM_SELECTED_CHATS_MAX_COUNT) {
    return undefined;
  }

  const selectedChatById = new Map<string, TelegramSelectedChat>();

  for (const chat of value) {
    if (!isObject(chat) || !('id' in chat) || !isNonEmptyString(chat.id)) {
      return undefined;
    }

    selectedChatById.set(chat.id, {
      id: chat.id,
      name:
        'name' in chat && isString(chat.name)
          ? chat.name.slice(0, TELEGRAM_SELECTED_CHAT_NAME_MAX_LENGTH)
          : '',
    });
  }

  return [...selectedChatById.values()];
};

export const parseTelegramSettingsUpdate = (
  body: Record<string, unknown> | null | undefined,
): Partial<TelegramSettings> & { visibility?: TelegramVisibility } => {
  const update: Partial<TelegramSettings> & {
    visibility?: TelegramVisibility;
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
