import {
  isArray,
  isNonEmptyString,
  isObject,
  isString,
} from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/instagram-selected-chat-name-max-length.constant';
import { INSTAGRAM_SELECTED_CHATS_MAX_COUNT } from 'src/constants/instagram-selected-chats-max-count.constant';
import { type InstagramContactAutoCreationPolicy } from 'src/types/instagram-contact-auto-creation-policy.type';
import { type InstagramImportPolicy } from 'src/types/instagram-import-policy.type';
import { type InstagramSelectedChat } from 'src/types/instagram-selected-chat.type';
import { type InstagramSettings } from 'src/types/instagram-settings.type';
import { type InstagramVisibility } from 'src/types/instagram-visibility.type';

const IMPORT_POLICIES: InstagramImportPolicy[] = [
  'ALL',
  'CONTACTS_ONLY',
  'SELECTED',
];

const CONTACT_AUTO_CREATION_POLICIES: InstagramContactAutoCreationPolicy[] = [
  'SENT_AND_RECEIVED',
  'SENT',
  'NONE',
];

const VISIBILITIES: InstagramVisibility[] = ['SHARE_EVERYTHING', 'METADATA'];

const isOneOf = <TValue extends string | number>(
  values: readonly TValue[],
  value: unknown,
): value is TValue => values.some((candidate) => candidate === value);

const parseSelectedChats = (
  value: unknown,
): InstagramSelectedChat[] | undefined => {
  if (!isArray(value) || value.length > INSTAGRAM_SELECTED_CHATS_MAX_COUNT) {
    return undefined;
  }

  const selectedChatById = new Map<string, InstagramSelectedChat>();

  for (const chat of value) {
    if (!isObject(chat) || !('id' in chat) || !isNonEmptyString(chat.id)) {
      return undefined;
    }

    selectedChatById.set(chat.id, {
      id: chat.id,
      name:
        'name' in chat && isString(chat.name)
          ? chat.name.slice(0, INSTAGRAM_SELECTED_CHAT_NAME_MAX_LENGTH)
          : '',
    });
  }

  return [...selectedChatById.values()];
};

export const parseInstagramSettingsUpdate = (
  body: Record<string, unknown> | null | undefined,
): Partial<InstagramSettings> & { visibility?: InstagramVisibility } => {
  const update: Partial<InstagramSettings> & {
    visibility?: InstagramVisibility;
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
