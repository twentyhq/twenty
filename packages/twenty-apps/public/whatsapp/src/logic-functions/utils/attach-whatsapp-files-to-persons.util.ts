import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  type IngestMessageAttachment,
  uploadMessageAttachment,
} from 'twenty-sdk/logic-function';

import { type WhatsappAttachmentFile } from 'src/logic-functions/types/whatsapp-attachment-file.type';

const getRemainingTimeSignal = (deadlineAtMs: number): AbortSignal =>
  AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1));

// A Files field holds its own upload, so the person gets a copy of the message file
export const attachWhatsappFilesToPersons = async ({
  personIds,
  files,
  deadlineAtMs,
}: {
  personIds: string[];
  files: WhatsappAttachmentFile[];
  deadlineAtMs: number;
}): Promise<void> => {
  for (const personId of personIds) {
    const uploadedFiles: IngestMessageAttachment[] = [];

    for (const { filename, content } of files) {
      if (Date.now() >= deadlineAtMs) {
        console.warn(
          `[whatsapp] file import onto person ${personId} reached the job deadline, remaining files skipped`,
        );

        break;
      }

      try {
        uploadedFiles.push(
          await uploadMessageAttachment({
            filename,
            content: new Uint8Array(content),
            signal: getRemainingTimeSignal(deadlineAtMs),
          }),
        );
      } catch (error) {
        console.warn(
          `[whatsapp] file ${filename} not added to person ${personId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (uploadedFiles.length === 0) {
      continue;
    }

    try {
      await new CoreApiClient({ runAs: 'application' }).mutation({
        createAttachments: {
          __args: {
            data: uploadedFiles.map(({ fileId, label }) => ({
              name: label,
              file: [{ fileId, label }],
              targetPersonId: personId,
            })),
          },
          id: true,
        },
      });
    } catch (error) {
      console.warn(
        `[whatsapp] files not added to person ${personId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
};
