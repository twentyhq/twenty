import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import { LINKEDIN_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES } from 'src/constants/linkedin-send-message-attachments-max-total-size-bytes.constant';

export const assertSendMessageAttachmentsAnnouncedSizeOrThrow = (
  attachments: Pick<SendAppMessageAttachment, 'size'>[],
): void => {
  const announcedTotalSizeBytes = attachments.reduce(
    (totalSizeBytes, { size }) => totalSizeBytes + size,
    0,
  );

  if (
    announcedTotalSizeBytes >
    LINKEDIN_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES
  ) {
    throw new Error(
      `Attachments are larger than ${LINKEDIN_SEND_MESSAGE_ATTACHMENTS_MAX_TOTAL_SIZE_BYTES} bytes in total`,
    );
  }
};
