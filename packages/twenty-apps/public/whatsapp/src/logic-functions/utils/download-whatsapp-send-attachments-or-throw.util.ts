import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import { WHATSAPP_ATTACHMENT_MAX_SIZE_BYTES } from 'src/constants/whatsapp-attachment-max-size-bytes.constant';
import { WHATSAPP_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES } from 'src/constants/whatsapp-send-message-attachments-max-total-size-bytes.constant';
import { downloadSendMessageAttachmentOrThrow } from 'src/logic-functions/utils/download-send-message-attachment.util';
import { type UnipileOutgoingAttachment } from 'src/unipile/types/unipile-outgoing-attachment.type';

export const downloadWhatsappSendAttachmentsOrThrow = async ({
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
    WHATSAPP_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES
  ) {
    throw new Error(
      `Attachments of a message are larger than ${WHATSAPP_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES} bytes in total`,
    );
  }

  const unipileAttachments: UnipileOutgoingAttachment[] = [];
  let remainingSizeBytes =
    WHATSAPP_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES;

  for (const attachment of attachments) {
    const unipileAttachment = await downloadSendMessageAttachmentOrThrow({
      attachment,
      maxSizeBytes: Math.min(
        WHATSAPP_ATTACHMENT_MAX_SIZE_BYTES,
        remainingSizeBytes,
      ),
      deadlineAtMs,
    });

    remainingSizeBytes -= unipileAttachment.content.byteLength;
    unipileAttachments.push(unipileAttachment);
  }

  return unipileAttachments;
};
