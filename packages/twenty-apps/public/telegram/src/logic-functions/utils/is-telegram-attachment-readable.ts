import { isNumber } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import {
  TELEGRAM_ASSISTANT_ATTACHMENT_MIME_TYPES,
  TELEGRAM_ASSISTANT_MAX_ATTACHMENT_SIZE_BYTES,
} from 'src/constants/telegram-bot';
import { type TelegramInboundAttachment } from 'src/logic-functions/types/telegram-inbound-attachment.type';

export const isTelegramAttachmentReadable = ({
  mimeType,
  sizeBytes,
}: Pick<TelegramInboundAttachment, 'mimeType' | 'sizeBytes'>): boolean =>
  isDefined(mimeType) &&
  TELEGRAM_ASSISTANT_ATTACHMENT_MIME_TYPES.includes(mimeType) &&
  (!isNumber(sizeBytes) ||
    sizeBytes <= TELEGRAM_ASSISTANT_MAX_ATTACHMENT_SIZE_BYTES);
