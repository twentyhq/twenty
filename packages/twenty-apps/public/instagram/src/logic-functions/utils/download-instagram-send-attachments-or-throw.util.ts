import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import { INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES } from 'src/constants/instagram-attachment-max-size-bytes.constant';
import { INSTAGRAM_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES } from 'src/constants/instagram-send-message-attachments-max-total-size-bytes.constant';
import { downloadSendMessageAttachmentOrThrow } from 'src/logic-functions/utils/download-send-message-attachment.util';
import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';

export const downloadInstagramSendAttachmentsOrThrow = async ({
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
    INSTAGRAM_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES
  ) {
    throw new Error(
      `Attachments of a message are larger than ${INSTAGRAM_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES} bytes in total`,
    );
  }

  const unipileAttachments: UnipileOutgoingAttachment[] = [];
  let remainingSizeBytes =
    INSTAGRAM_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES;

  for (const attachment of attachments) {
    const unipileAttachment = await downloadSendMessageAttachmentOrThrow({
      attachment,
      maxSizeBytes: Math.min(
        INSTAGRAM_ATTACHMENT_MAX_SIZE_BYTES,
        remainingSizeBytes,
      ),
      deadlineAtMs,
    });

    remainingSizeBytes -= unipileAttachment.content.byteLength;
    unipileAttachments.push(unipileAttachment);
  }

  return unipileAttachments;
};
