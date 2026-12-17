import { isNonEmptyString } from '@sniptt/guards';
import {
  type IngestMessageAttachment,
  uploadMessageAttachment,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES,
  INSTAGRAM_IMPORTED_ATTACHMENT_TYPES,
} from 'src/constants/instagram-attachments.constant';
import { type InstagramAttachmentDownloadBudget } from 'src/logic-functions/types/instagram-attachment-download-budget.type';
import { type InstagramMessageAttachments } from 'src/logic-functions/types/instagram-message-attachments.type';
import { buildInstagramAttachmentFilename } from 'src/logic-functions/utils/build-instagram-attachment-filename.util';
import { isTransientInstagramError } from 'src/logic-functions/utils/is-transient-instagram-error.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageAttachment } from 'src/unipile/types/unipile-message-attachment.type';
import { downloadUnipileMessageAttachment } from 'src/unipile/utils/download-unipile-message-attachment.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const isImportableAttachment = (
  attachment: UnipileMessageAttachment,
): boolean =>
  INSTAGRAM_IMPORTED_ATTACHMENT_TYPES.includes(attachment.type) &&
  !attachment.is_unavailable &&
  (!isDefined(attachment.file_size) ||
    attachment.file_size <= INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES);

type DownloadedAttachment = {
  attachment: UnipileMessageAttachment;
  content: Buffer;
};

type AttachmentDownloadInput = {
  unipileAccountId: string;
  message: UnipileMessage;
  attachment: UnipileMessageAttachment;
  deadlineAtMs: number;
  downloadBudget: InstagramAttachmentDownloadBudget | undefined;
};

const downloadUnipileAttachmentContent = async ({
  unipileAccountId,
  message,
  attachment,
  deadlineAtMs,
  downloadBudget,
}: AttachmentDownloadInput): Promise<Buffer> => {
  const { content, rateLimit } = await downloadUnipileMessageAttachment({
    accountId: unipileAccountId,
    chatId: message.chat_id,
    messageId: message.id,
    attachmentId: attachment.id,
    maxSizeBytes: INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES,
    deadlineAtMs,
  });

  if (isDefined(rateLimit)) {
    await downloadBudget?.recordRateLimit(rateLimit);
  }

  return content;
};

const downloadAttachment = async (
  input: AttachmentDownloadInput,
): Promise<Buffer | undefined> => {
  const { message, attachment } = input;
  const content = isNonEmptyString(attachment.content)
    ? Buffer.from(attachment.content, 'base64')
    : await downloadUnipileAttachmentContent(input);

  if (content.byteLength > INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES) {
    console.warn(
      `[instagram] attachment ${attachment.id} of message ${message.id} not imported: larger than ${INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES} bytes`,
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
    `[instagram] attachment ${attachmentId} of message ${messageId} not imported: ${error instanceof Error ? error.message : String(error)}`,
  );

const warnDeadlineReached = (message: UnipileMessage) =>
  console.warn(
    `[instagram] chat ${message.chat_id}: attachment import reached the job deadline, files of message ${message.id} and later ones skipped`,
  );

// A message only gets attachments once, so a set cut by the deadline is dropped,
// and every file is downloaded before any upload so a dropped set leaves no stored files
export const importInstagramMessageAttachments = async ({
  unipileAccountId,
  messages,
  deadlineAtMs,
  downloadBudget,
  onMessageAttachments,
}: {
  unipileAccountId: string;
  messages: UnipileMessage[];
  deadlineAtMs: number;
  downloadBudget?: InstagramAttachmentDownloadBudget;
  onMessageAttachments: (
    messageAttachments: InstagramMessageAttachments,
  ) => Promise<void>;
}): Promise<number> => {
  let importedCount = 0;

  for (const message of messages) {
    const downloadedAttachments: DownloadedAttachment[] = [];

    for (const attachment of (message.attachments ?? []).filter(
      isImportableAttachment,
    )) {
      if (Date.now() >= deadlineAtMs) {
        warnDeadlineReached(message);

        return importedCount;
      }

      if (
        !isNonEmptyString(attachment.content) &&
        isDefined(downloadBudget) &&
        (await downloadBudget.isUsedUp())
      ) {
        console.warn(
          `[instagram] chat ${message.chat_id}: attachment download quota used up, files of message ${message.id} and later ones skipped`,
        );

        return importedCount;
      }

      try {
        const content = await downloadAttachment({
          unipileAccountId,
          message,
          attachment,
          deadlineAtMs,
          downloadBudget,
        });

        if (isDefined(content)) {
          downloadedAttachments.push({ attachment, content });
        }
      } catch (error) {
        if (Date.now() >= deadlineAtMs) {
          warnDeadlineReached(message);

          return importedCount;
        }

        // Committing the rest would mark the message as having attachments, so the missing file is never retried
        if (
          error instanceof UnipileRateLimitError ||
          isTransientInstagramError(error)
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
            filename: buildInstagramAttachmentFilename(attachment),
            content: new Uint8Array(content),
            signal: AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1)),
          }),
        );
      } catch (error) {
        hasUploadFailedAtDeadline ||= Date.now() >= deadlineAtMs;

        if (!hasUploadFailedAtDeadline && isTransientInstagramError(error)) {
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
    } catch (error) {
      if (Date.now() < deadlineAtMs && isTransientInstagramError(error)) {
        throw error;
      }

      console.warn(
        `[instagram] attachments of message ${message.id} not attached: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return importedCount;
};
