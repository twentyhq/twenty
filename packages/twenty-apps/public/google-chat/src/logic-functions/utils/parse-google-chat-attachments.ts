import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_DRIVE_FILE_ATTACHMENT_SOURCE } from 'src/logic-functions/constants/google-chat-drive-file-attachment-source';
import { type GoogleChatAttachment } from 'src/logic-functions/types/google-chat-attachment.type';
import { type GoogleChatInboundAttachment } from 'src/logic-functions/types/google-chat-inbound-attachment.type';
import { sanitizeGoogleChatAttachmentFileName } from 'src/logic-functions/utils/sanitize-google-chat-attachment-file-name';
import { toOptionalString } from 'src/logic-functions/utils/to-optional-string';

export const parseGoogleChatAttachments = (
  attachments: GoogleChatAttachment[] | undefined,
): GoogleChatInboundAttachment[] =>
  (attachments ?? []).map((attachment) => {
    const isDriveFile =
      attachment.source === GOOGLE_CHAT_DRIVE_FILE_ATTACHMENT_SOURCE ||
      isDefined(attachment.driveDataRef);

    return {
      fileName: sanitizeGoogleChatAttachmentFileName(attachment.contentName),
      contentType: toOptionalString(attachment.contentType?.toLowerCase()),
      isDriveFile,
      mediaResourceName: isDriveFile
        ? undefined
        : toOptionalString(attachment.attachmentDataRef?.resourceName),
    };
  });
