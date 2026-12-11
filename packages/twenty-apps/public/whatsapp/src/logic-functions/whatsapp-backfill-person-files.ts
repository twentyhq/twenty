import { defineLogicFunction } from 'twenty-sdk/define';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_BACKFILL_PERSON_FILES_STOP_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-backfill-person-files-stop-margin-milliseconds.constant';
import { WHATSAPP_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS } from 'src/constants/whatsapp-backfill-person-files-timeout-seconds.constant';
import { WHATSAPP_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappBackfillPersonFilesJobPayload } from 'src/logic-functions/types/whatsapp-backfill-person-files-job-payload.type';
import { attachWhatsappFilesToPersons } from 'src/logic-functions/utils/attach-whatsapp-files-to-persons.util';
import { downloadTwentyFile } from 'src/logic-functions/utils/download-twenty-file.util';
import { enqueueWhatsappBackfillPersonFilesJob } from 'src/logic-functions/utils/enqueue-whatsapp-backfill-person-files-job.util';
import { findWhatsappMessageAttachmentsPage } from 'src/logic-functions/utils/find-whatsapp-message-attachments-page.util';
import { getWhatsappFilePersonIds } from 'src/logic-functions/utils/get-whatsapp-file-person-ids.util';

type WhatsappBackfillPersonFilesResult = {
  status: 'COMPLETED' | 'CONTINUED';
  copiedFileCount: number;
};

export const whatsappBackfillPersonFilesHandler = async (
  payload: WhatsappBackfillPersonFilesJobPayload,
): Promise<WhatsappBackfillPersonFilesResult> => {
  const invokedAt = Date.now();
  const timeoutAtMs =
    invokedAt + WHATSAPP_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS * 1000;
  const fileDeadlineAtMs =
    timeoutAtMs - WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const stopAtMs =
    timeoutAtMs - WHATSAPP_BACKFILL_PERSON_FILES_STOP_MARGIN_MILLISECONDS;

  // Copies on a person skip the per-channel message visibility the server enforces
  const channelHandleById = new Map(
    (await listMessageChannels())
      .filter(({ visibility }) => visibility === 'SHARE_EVERYTHING')
      .map(({ id, handle }) => [id, handle]),
  );
  let cursor = payload.cursor;
  let copiedFileCount = 0;

  if (channelHandleById.size === 0) {
    return { status: 'COMPLETED', copiedFileCount };
  }

  while (true) {
    const page = await findWhatsappMessageAttachmentsPage({
      importedBefore: payload.importedBefore,
      cursor,
    });

    for (const attachment of page.items) {
      if (Date.now() >= stopAtMs) {
        await enqueueWhatsappBackfillPersonFilesJob({
          importedBefore: payload.importedBefore,
          cursor,
          pageIndex: payload.pageIndex + 1,
        });
        console.log(
          `[whatsapp] person files backfill: ${copiedFileCount} files copied, continuing in a new job`,
        );

        return { status: 'CONTINUED', copiedFileCount };
      }

      cursor = attachment.cursor;

      const channelHandle = attachment.messageChannelIds
        .map((channelId) => channelHandleById.get(channelId))
        .find(isDefined);
      const personIds = isDefined(channelHandle)
        ? getWhatsappFilePersonIds({
            participants: attachment.participants,
            channelHandle,
            // Stored participants omit members with hidden numbers, so a group can look one-to-one
            isGroupChat: true,
          })
        : [];

      if (personIds.length === 0 || !isDefined(attachment.url)) {
        continue;
      }

      try {
        const content = await downloadTwentyFile({
          url: attachment.url,
          deadlineAtMs: fileDeadlineAtMs,
        });

        await attachWhatsappFilesToPersons({
          personIds,
          files: [{ filename: attachment.label, content }],
          deadlineAtMs: fileDeadlineAtMs,
        });
        copiedFileCount += 1;
      } catch (error) {
        console.warn(
          `[whatsapp] person files backfill: ${attachment.label} not copied: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (!page.hasNextPage || page.items.length === 0) {
      console.log(
        `[whatsapp] person files backfill completed: ${copiedFileCount} files copied`,
      );

      return { status: 'COMPLETED', copiedFileCount };
    }
  }
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-backfill-person-files',
  description:
    'Adds the files of WhatsApp messages imported before files reached People to the Files of the contact they were shared with.',
  timeoutSeconds: WHATSAPP_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS,
  // A retried page would copy its files onto the person a second time
  retryLimit: 0,
  handler: whatsappBackfillPersonFilesHandler,
});
