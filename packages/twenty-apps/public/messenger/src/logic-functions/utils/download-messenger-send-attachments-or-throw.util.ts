import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import {
  MESSENGER_ATTACHMENT_MAX_SIZE_BYTES,
  MESSENGER_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES,
} from 'src/constants/messenger-attachments.constant';
import { downloadSendMessageAttachmentOrThrow } from 'src/logic-functions/utils/download-send-message-attachment.util';
import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';

export const downloadMessengerSendAttachmentsOrThrow = async ({
  attachments,
  deadlineAtMs,
}: {
  attachments: SendAppMessageAttachment[];
  deadlineAtMs: number;
}): Promise<UnipileOutgoingAttachment[]> => {
  const announcedTotalSizeBytes = attachments.reduce(
    (totalSizeBytes, { size }) => totalSizeBytes + size,
    0,
  );

  if (
    announcedTotalSizeBytes >
    MESSENGER_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES
  ) {
    throw new Error(
      `Attachments of a message are larger than ${MESSENGER_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES} bytes in total`,
    );
  }

  const unipileAttachments: UnipileOutgoingAttachment[] = [];
  let remainingSizeBytes =
    MESSENGER_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES;

  for (const attachment of attachments) {
    const unipileAttachment = await downloadSendMessageAttachmentOrThrow({
      attachment,
      maxSizeBytes: Math.min(
        MESSENGER_ATTACHMENT_MAX_SIZE_BYTES,
        remainingSizeBytes,
      ),
      deadlineAtMs,
    });

    remainingSizeBytes -= unipileAttachment.content.byteLength;
    unipileAttachments.push(unipileAttachment);
  }

  return unipileAttachments;
};
