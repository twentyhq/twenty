import { isNonEmptyString } from '@sniptt/guards';
import {
  type IngestMessageAttachment,
  uploadMessageAttachment,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  MESSENGER_ATTACHMENT_MAX_SIZE_BYTES,
  MESSENGER_IMPORTED_ATTACHMENT_TYPES,
} from 'src/constants/messenger-attachments.constant';
import { type MessengerMessageAttachments } from 'src/logic-functions/types/messenger-message-attachments.type';
import { buildMessengerAttachmentFilename } from 'src/logic-functions/utils/build-messenger-attachment-filename.util';
import { isTransientMessengerError } from 'src/logic-functions/utils/is-transient-messenger-error.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageAttachment } from 'src/unipile/types/unipile-message-attachment.type';
import { downloadUnipileMessageAttachment } from 'src/unipile/utils/download-unipile-message-attachment.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const getAttachmentSkipReason = (
  attachment: UnipileMessageAttachment,
): string | undefined => {
  if (!MESSENGER_IMPORTED_ATTACHMENT_TYPES.includes(attachment.type)) {
    return `type ${attachment.type} is not imported`;
  }

  if (attachment.is_unavailable === true) {
    return 'Unipile marks it unavailable';
  }

  if (
    isDefined(attachment.file_size) &&
    attachment.file_size > MESSENGER_ATTACHMENT_MAX_SIZE_BYTES
  ) {
    return `larger than ${MESSENGER_ATTACHMENT_MAX_SIZE_BYTES} bytes`;
  }

  return undefined;
};

const isImportableAttachment = (
  message: UnipileMessage,
  attachment: UnipileMessageAttachment,
): boolean => {
  const skipReason = getAttachmentSkipReason(attachment);

  console.log(
    `[messenger] attachment ${attachment.id} of message ${message.id}: type ${attachment.type}, mimetype ${attachment.mimetype}, ${attachment.file_size ?? '?'} bytes, ${isNonEmptyString(attachment.content) ? 'inline content' : 'to download'}${isDefined(skipReason) ? `, skipped: ${skipReason}` : ''}`,
  );

  return !isDefined(skipReason);
};

type DownloadedAttachment = {
  attachment: UnipileMessageAttachment;
  content: Buffer;
};

const downloadAttachment = async ({
  unipileAccountId,
  message,
  attachment,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  message: UnipileMessage;
  attachment: UnipileMessageAttachment;
  deadlineAtMs: number;
}): Promise<Buffer | undefined> => {
  const content = isNonEmptyString(attachment.content)
    ? Buffer.from(attachment.content, 'base64')
    : await downloadUnipileMessageAttachment({
        accountId: unipileAccountId,
        chatId: message.chat_id,
        messageId: message.id,
        attachmentId: attachment.id,
        maxSizeBytes: MESSENGER_ATTACHMENT_MAX_SIZE_BYTES,
        deadlineAtMs,
      });

  if (content.byteLength > MESSENGER_ATTACHMENT_MAX_SIZE_BYTES) {
    console.warn(
      `[messenger] attachment ${attachment.id} of message ${message.id} not imported: larger than ${MESSENGER_ATTACHMENT_MAX_SIZE_BYTES} bytes`,
    );

    return undefined;
  }

  return content;
};

const warnAttachmentNotImported = ({
  attachmentId,
  messageId,
  error,
}: {
  attachmentId: string;
  messageId: string;
  error: unknown;
}) =>
  console.warn(
    `[messenger] attachment ${attachmentId} of message ${messageId} not imported: ${error instanceof Error ? error.message : String(error)}`,
  );

const warnDeadlineReached = (message: UnipileMessage) =>
  console.warn(
    `[messenger] chat ${message.chat_id}: attachment import reached the job deadline, files of message ${message.id} and later ones skipped`,
  );

// A message only gets attachments once, so a set cut by the deadline is dropped,
// and every file is downloaded before any upload so a dropped set leaves no stored files
export const importMessengerMessageAttachments = async ({
  unipileAccountId,
  messages,
  deadlineAtMs,
  onMessageAttachments,
}: {
  unipileAccountId: string;
  messages: UnipileMessage[];
  deadlineAtMs: number;
  onMessageAttachments: (
    messageAttachments: MessengerMessageAttachments,
  ) => Promise<void>;
}): Promise<number> => {
  let importedCount = 0;

  for (const message of messages) {
    const downloadedAttachments: DownloadedAttachment[] = [];

    console.log(
      `[messenger] message ${message.id}: ${message.attachments?.length ?? 0} attachments listed by Unipile`,
    );

    for (const attachment of (message.attachments ?? []).filter((attachment) =>
      isImportableAttachment(message, attachment),
    )) {
      if (Date.now() >= deadlineAtMs) {
        warnDeadlineReached(message);

        return importedCount;
      }

      const downloadStartedAtMs = Date.now();

      console.log(
        `[messenger] attachment ${attachment.id} of message ${message.id}: downloading, ${Math.round((deadlineAtMs - downloadStartedAtMs) / 1000)}s left before the deadline`,
      );

      try {
        const content = await downloadAttachment({
          unipileAccountId,
          message,
          attachment,
          deadlineAtMs,
        });

        if (isDefined(content)) {
          console.log(
            `[messenger] attachment ${attachment.id} of message ${message.id}: downloaded ${content.byteLength} bytes in ${Date.now() - downloadStartedAtMs}ms`,
          );
          downloadedAttachments.push({ attachment, content });
        } else {
          console.log(
            `[messenger] attachment ${attachment.id} of message ${message.id}: download returned no content`,
          );
        }
      } catch (error) {
        console.warn(
          `[messenger] attachment ${attachment.id} of message ${message.id}: download failed after ${Date.now() - downloadStartedAtMs}ms: ${error instanceof Error ? `${error.name} ${error.message}` : JSON.stringify(error)}`,
        );

        if (Date.now() >= deadlineAtMs) {
          warnDeadlineReached(message);

          return importedCount;
        }

        // Committing the rest would mark the message as having attachments, so the missing file is never retried
        if (
          error instanceof UnipileRateLimitError ||
          isTransientMessengerError(error)
        ) {
          throw error;
        }

        warnAttachmentNotImported({
          attachmentId: attachment.id,
          messageId: message.id,
          error,
        });
      }
    }

    if (downloadedAttachments.length === 0) {
      continue;
    }

    console.log(
      `[messenger] message ${message.id}: ${downloadedAttachments.length} attachments downloaded, uploading`,
    );

    if (Date.now() >= deadlineAtMs) {
      warnDeadlineReached(message);

      return importedCount;
    }

    const attachments: IngestMessageAttachment[] = [];
    let hasUploadFailedAtDeadline = false;

    for (const { attachment, content } of downloadedAttachments) {
      try {
        attachments.push(
          await uploadMessageAttachment({
            filename: buildMessengerAttachmentFilename(attachment),
            content: new Uint8Array(content),
            signal: AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1)),
          }),
        );
      } catch (error) {
        hasUploadFailedAtDeadline ||= Date.now() >= deadlineAtMs;

        if (!hasUploadFailedAtDeadline && isTransientMessengerError(error)) {
          throw error;
        }

        warnAttachmentNotImported({
          attachmentId: attachment.id,
          messageId: message.id,
          error,
        });
      }
    }

    if (hasUploadFailedAtDeadline) {
      warnDeadlineReached(message);

      return importedCount;
    }

    if (attachments.length === 0) {
      continue;
    }

    try {
      await onMessageAttachments({
        messageExternalId: message.id,
        attachments,
      });
      importedCount += attachments.length;
      console.log(
        `[messenger] message ${message.id}: ${attachments.length} attachments attached`,
      );
    } catch (error) {
      if (Date.now() < deadlineAtMs && isTransientMessengerError(error)) {
        throw error;
      }

      console.warn(
        `[messenger] attachments of message ${message.id} not attached: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return importedCount;
};
