import { isNonEmptyArray } from '@sniptt/guards';

import { GOOGLE_CHAT_ATTACHMENT_IMPORT_BUDGET_MS } from 'src/logic-functions/constants/google-chat-attachment-import-budget-ms';
import { type GoogleChatImportedAttachments } from 'src/logic-functions/types/google-chat-imported-attachments.type';
import { type GoogleChatInboundAttachment } from 'src/logic-functions/types/google-chat-inbound-attachment.type';
import { type GoogleChatReplyTarget } from 'src/logic-functions/types/google-chat-reply-target.type';
import { buildGoogleChatRefusedFilesText } from 'src/logic-functions/utils/build-google-chat-refused-files-text';
import { importGoogleChatAttachments } from 'src/logic-functions/utils/import-google-chat-attachments';
import { sendGoogleChatMessage } from 'src/logic-functions/utils/send-google-chat-message';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

export const importGoogleChatAttachmentsAndReport = async ({
  accessToken,
  replyTarget,
  attachments,
  deadlineAtMs,
}: {
  accessToken: string;
  replyTarget: GoogleChatReplyTarget;
  attachments: GoogleChatInboundAttachment[];
  deadlineAtMs: number;
}): Promise<GoogleChatImportedAttachments> => {
  const imported = await importGoogleChatAttachments({
    accessToken,
    attachments,
    deadlineAtMs: Math.min(
      deadlineAtMs,
      Date.now() + GOOGLE_CHAT_ATTACHMENT_IMPORT_BUDGET_MS,
    ),
  }).catch((error: unknown): GoogleChatImportedAttachments => {
    console.warn(
      '[google-chat] could not import the attachments:',
      toErrorMessage(error),
    );

    return {
      attachments: [],
      refusedFiles: attachments.map(({ fileName }) => ({
        fileName,
        reason: 'UNREADABLE',
      })),
    };
  });

  if (isNonEmptyArray(imported.refusedFiles)) {
    await sendGoogleChatMessage({
      accessToken,
      replyTarget,
      text: buildGoogleChatRefusedFilesText(imported.refusedFiles),
    }).catch((error: unknown) =>
      console.warn('[google-chat] could not report the refused files', error),
    );
  }

  return imported;
};
