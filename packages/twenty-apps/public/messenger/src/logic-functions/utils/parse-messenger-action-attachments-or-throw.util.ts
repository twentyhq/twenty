import {
  isNonEmptyString,
  isNumber,
  isObject,
  isUndefined,
} from '@sniptt/guards';
import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

const isSendAppMessageAttachment = (
  value: unknown,
): value is SendAppMessageAttachment =>
  isObject(value) &&
  'filename' in value &&
  isNonEmptyString(value.filename) &&
  'contentType' in value &&
  isNonEmptyString(value.contentType) &&
  'size' in value &&
  isNumber(value.size) &&
  'downloadUrl' in value &&
  isNonEmptyString(value.downloadUrl);

export const parseMessengerActionAttachmentsOrThrow = (
  attachments: unknown,
): SendAppMessageAttachment[] => {
  if (isUndefined(attachments)) {
    return [];
  }

  if (
    !Array.isArray(attachments) ||
    !attachments.every(isSendAppMessageAttachment)
  ) {
    throw new Error('attachments must be a list of files.');
  }

  return attachments;
};
