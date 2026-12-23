import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';

// Editing a message in an encrypted chat also delivers a blank message under a new id
export const hasMessengerMessageContent = (
  message: Pick<
    UnipileMessage,
    'is_event' | 'is_deleted' | 'text' | 'attachments'
  >,
): boolean =>
  !message.is_event &&
  !message.is_deleted &&
  (isNonEmptyString(message.text) || isNonEmptyArray(message.attachments));
