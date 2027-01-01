import { isNonEmptyArray, isString } from '@sniptt/guards';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_ATTACHMENT_DOWNLOAD_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-attachment-download-timeout-ms';
import { GOOGLE_CHAT_ATTACHMENT_FILE_EXTENSIONS } from 'src/logic-functions/constants/google-chat-attachment-file-extensions';
import { GOOGLE_CHAT_ATTACHMENT_MAX_COUNT } from 'src/logic-functions/constants/google-chat-attachment-max-count';
import { GOOGLE_CHAT_ATTACHMENT_UPLOAD_TIMEOUT_MS } from 'src/logic-functions/constants/google-chat-attachment-upload-timeout-ms';
import { type GoogleChatImportedAttachments } from 'src/logic-functions/types/google-chat-imported-attachments.type';
import { type GoogleChatInboundAttachment } from 'src/logic-functions/types/google-chat-inbound-attachment.type';
import { type GoogleChatRefusedFile } from 'src/logic-functions/types/google-chat-refused-file.type';
import { buildGoogleChatAttachmentUploadFileName } from 'src/logic-functions/utils/build-google-chat-attachment-upload-file-name';
import { downloadGoogleChatAttachment } from 'src/logic-functions/utils/download-google-chat-attachment';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';
import { uploadFileToAgentChatOrThrow } from 'src/logic-functions/utils/upload-file-to-agent-chat-or-throw';

type ImportOutcome = { fileId: string } | GoogleChatRefusedFile['reason'];

const importGoogleChatAttachment = async ({
  accessToken,
  attachment,
  metadataClient,
  deadlineAtMs,
}: {
  accessToken: string;
  attachment: GoogleChatInboundAttachment;
  metadataClient: MetadataApiClient;
  deadlineAtMs: number;
}): Promise<ImportOutcome> => {
  if (attachment.isDriveFile) {
    return 'DRIVE_FILE';
  }

  const extensions = GOOGLE_CHAT_ATTACHMENT_FILE_EXTENSIONS.get(
    attachment.contentType ?? '',
  );

  if (!isDefined(extensions)) {
    return 'UNSUPPORTED_TYPE';
  }

  const remainingMs = deadlineAtMs - Date.now();

  if (!isDefined(attachment.mediaResourceName) || remainingMs <= 0) {
    return 'UNREADABLE';
  }

  const download = await downloadGoogleChatAttachment({
    accessToken,
    mediaResourceName: attachment.mediaResourceName,
    timeoutMs: Math.min(
      GOOGLE_CHAT_ATTACHMENT_DOWNLOAD_TIMEOUT_MS,
      remainingMs,
    ),
  });

  if (!download.success) {
    return download.reason === 'TOO_LARGE' ? 'TOO_LARGE' : 'UNREADABLE';
  }

  try {
    const fileId = await uploadFileToAgentChatOrThrow({
      metadataClient,
      fileName: buildGoogleChatAttachmentUploadFileName({
        fileName: attachment.fileName,
        extensions,
      }),
      bytes: download.bytes,
      timeoutMs: Math.min(
        GOOGLE_CHAT_ATTACHMENT_UPLOAD_TIMEOUT_MS,
        Math.max(deadlineAtMs - Date.now(), 1),
      ),
    });

    return { fileId };
  } catch (error) {
    console.warn(
      '[google-chat] attachment upload failed:',
      toErrorMessage(error),
    );

    return 'UNREADABLE';
  }
};

export const importGoogleChatAttachments = async ({
  accessToken,
  attachments,
  deadlineAtMs,
}: {
  accessToken: string;
  attachments: GoogleChatInboundAttachment[];
  deadlineAtMs: number;
}): Promise<GoogleChatImportedAttachments> => {
  const imported: GoogleChatImportedAttachments = {
    attachments: [],
    refusedFiles: [],
  };

  if (!isNonEmptyArray(attachments)) {
    return imported;
  }

  const metadataClient = new MetadataApiClient({
    signal: AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1)),
  });

  for (const attachment of attachments) {
    const { fileName } = attachment;
    const outcome =
      imported.attachments.length >= GOOGLE_CHAT_ATTACHMENT_MAX_COUNT
        ? 'TOO_MANY'
        : await importGoogleChatAttachment({
            accessToken,
            attachment,
            metadataClient,
            deadlineAtMs,
          });

    if (isString(outcome)) {
      imported.refusedFiles.push({ fileName, reason: outcome });
    } else {
      imported.attachments.push({ fileId: outcome.fileId, filename: fileName });
    }
  }

  return imported;
};
