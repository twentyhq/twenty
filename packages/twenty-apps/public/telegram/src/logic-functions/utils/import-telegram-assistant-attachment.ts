import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { TELEGRAM_ASSISTANT_ATTACHMENT_IMPORT_TIMEOUT_MS } from 'src/logic-functions/constants/telegram-assistant-attachment-import-timeout-ms';
import { TELEGRAM_ASSISTANT_ATTACHMENT_UPLOAD_TIMEOUT_MS } from 'src/logic-functions/constants/telegram-assistant-attachment-upload-timeout-ms';
import { type TelegramAssistantAttachment } from 'src/logic-functions/types/telegram-assistant-attachment.type';
import { type TelegramInboundAttachment } from 'src/logic-functions/types/telegram-inbound-attachment.type';
import { downloadTelegramFileOrThrow } from 'src/logic-functions/utils/download-telegram-file-or-throw';
import { raceAgainstTimeoutOrThrow } from 'src/logic-functions/utils/race-against-timeout-or-throw';
import { uploadFileToAgentChatOrThrow } from 'src/logic-functions/utils/upload-file-to-agent-chat-or-throw';

type TelegramAttachmentSource = {
  botToken: string;
  attachment: Pick<TelegramInboundAttachment, 'telegramFileId' | 'fileName'>;
};

const downloadAndUploadOrThrow = async ({
  botToken,
  attachment,
}: TelegramAttachmentSource): Promise<TelegramAssistantAttachment> => {
  const bytes = await downloadTelegramFileOrThrow({
    botToken,
    telegramFileId: attachment.telegramFileId,
  });
  const fileId = await uploadFileToAgentChatOrThrow({
    metadataClient: new MetadataApiClient(),
    fileName: attachment.fileName,
    bytes,
    timeoutMs: TELEGRAM_ASSISTANT_ATTACHMENT_UPLOAD_TIMEOUT_MS,
  });

  return { fileId, filename: attachment.fileName };
};

export const importTelegramAssistantAttachment = async ({
  botToken,
  attachment,
}: TelegramAttachmentSource): Promise<
  TelegramAssistantAttachment | undefined
> => {
  try {
    return await raceAgainstTimeoutOrThrow({
      promise: downloadAndUploadOrThrow({ botToken, attachment }),
      timeoutMs: TELEGRAM_ASSISTANT_ATTACHMENT_IMPORT_TIMEOUT_MS,
      timeoutError: new Error('the file took too long to import'),
    });
  } catch (error) {
    console.warn('[telegram] could not read the attached file', error);

    return undefined;
  }
};
