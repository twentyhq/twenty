import { isNonEmptyString, isNumber, isObject, isString } from '@sniptt/guards';
import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { assertSendMessageAttachmentsAnnouncedSizeOrThrow } from 'src/logic-functions/utils/assert-send-message-attachments-announced-size-or-throw.util';

const isLinkedinActionAttachment = (
  attachment: unknown,
): attachment is SendAppMessageAttachment =>
  isObject(attachment) &&
  'filename' in attachment &&
  isNonEmptyString(attachment.filename) &&
  'contentType' in attachment &&
  isString(attachment.contentType) &&
  'size' in attachment &&
  isNumber(attachment.size) &&
  'downloadUrl' in attachment &&
  isNonEmptyString(attachment.downloadUrl);

export const getLinkedinActionAttachmentsOrThrow = (
  attachments: unknown,
): SendAppMessageAttachment[] => {
  if (
    !isDefined(attachments) ||
    (isString(attachments) && !isNonEmptyString(attachments))
  ) {
    return [];
  }

  // A Twenty version without file inputs hands over what was typed in the field
  if (
    !Array.isArray(attachments) ||
    !attachments.every(isLinkedinActionAttachment)
  ) {
    throw new Error(
      'attachments must be files. Update Twenty to attach files to this step.',
    );
  }

  // Fails before the recipient lookup, which spends the account's daily profile lookups
  assertSendMessageAttachmentsAnnouncedSizeOrThrow(attachments);

  return attachments;
};
