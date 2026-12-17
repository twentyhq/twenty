import { isNonEmptyString } from '@sniptt/guards';
import {
  type IngestMessageAttachment,
  uploadMessageAttachment,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  TELEGRAM_ATTACHMENT_MAX_SIZE_BYTES,
  TELEGRAM_IMPORTED_ATTACHMENT_TYPES,
} from 'src/constants/telegram-attachments';
import { type TelegramAttachmentDownloadBudget } from 'src/logic-functions/types/telegram-attachment-download-budget.type';
import { type TelegramMessageAttachments } from 'src/logic-functions/types/telegram-message-attachments.type';
import { buildTelegramAttachmentFilename } from 'src/logic-functions/utils/build-telegram-attachment-filename.util';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileMessageAttachment } from 'src/unipile/types/unipile-message-attachment.type';
import { downloadUnipileMessageAttachment } from 'src/unipile/utils/download-unipile-message-attachment.util';
import {
  UnipileRateLimitError,
  UnipileRequestError,
} from 'src/unipile/utils/request-unipile.util';
import { StreamSizeLimitExceededError } from 'src/utils/read-stream-within-size-limit.util';

const isImportableAttachment = (
  attachment: UnipileMessageAttachment,
): boolean =>
  TELEGRAM_IMPORTED_ATTACHMENT_TYPES.includes(attachment.type) &&
  !attachment.is_unavailable &&
  (!isDefined(attachment.file_size) ||
    attachment.file_size <= TELEGRAM_ATTACHMENT_MAX_SIZE_BYTES);

const isPermanentDownloadError = (error: unknown): boolean =>
  error instanceof StreamSizeLimitExceededError ||
  (error instanceof UnipileRequestError &&
    !(error instanceof UnipileRateLimitError) &&
    isDefined(error.status) &&
    error.status >= 400 &&
    error.status < 500);

type DownloadedAttachment = {
  attachment: UnipileMessageAttachment;
  content: Buffer;
};

type AttachmentDownloadInput = {
  unipileAccountId: string;
  message: UnipileMessage;
  attachment: UnipileMessageAttachment;
  deadlineAtMs: number;
  downloadBudget: TelegramAttachmentDownloadBudget | undefined;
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
    maxSizeBytes: TELEGRAM_ATTACHMENT_MAX_SIZE_BYTES,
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

  if (content.byteLength > TELEGRAM_ATTACHMENT_MAX_SIZE_BYTES) {
    console.warn(
      `[telegram] attachment ${attachment.id} of message ${message.id} not imported: larger than ${TELEGRAM_ATTACHMENT_MAX_SIZE_BYTES} bytes`,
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
    `[telegram] attachment ${attachmentId} of message ${messageId} not imported: ${error instanceof Error ? error.message : String(error)}`,
  );

const warnDeadlineReached = (message: UnipileMessage) =>
  console.warn(
    `[telegram] chat ${message.chat_id}: attachment import reached the job deadline, files of message ${message.id} and later ones skipped`,
  );

// A message only gets attachments once, so a set cut by the deadline is dropped and a
// transient failure is thrown for the job to retry; only permanently missing files are skipped
export const importTelegramMessageAttachments = async ({
  unipileAccountId,
  messages,
  deadlineAtMs,
  downloadBudget,
  onMessageAttachments,
}: {
  unipileAccountId: string;
  messages: UnipileMessage[];
  deadlineAtMs: number;
  downloadBudget?: TelegramAttachmentDownloadBudget;
  onMessageAttachments: (
    messageAttachments: TelegramMessageAttachments,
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
          `[telegram] chat ${message.chat_id}: attachment download quota used up, files of message ${message.id} and later ones skipped`,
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

        if (!isPermanentDownloadError(error)) {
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

    for (const { attachment, content } of downloadedAttachments) {
      try {
        attachments.push(
          await uploadMessageAttachment({
            filename: buildTelegramAttachmentFilename(attachment),
            content: new Uint8Array(content),
            signal: AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1)),
          }),
        );
      } catch (error) {
        if (Date.now() < deadlineAtMs) {
          throw error;
        }

        warnDeadlineReached(message);

        return importedCount;
      }
    }

    try {
      await onMessageAttachments({
        messageExternalId: message.id,
        attachments,
      });
      importedCount += attachments.length;
    } catch (error) {
      console.warn(
        `[telegram] attachments of message ${message.id} not attached: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return importedCount;
};
