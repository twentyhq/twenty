import { defineLogicFunction } from 'twenty-sdk/define';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_BACKFILL_PERSON_FILES_STOP_MARGIN_MILLISECONDS } from 'src/constants/linkedin-backfill-person-files-stop-margin-milliseconds.constant';
import { LINKEDIN_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS } from 'src/constants/linkedin-backfill-person-files-timeout-seconds.constant';
import { LINKEDIN_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinBackfillPersonFilesJobPayload } from 'src/logic-functions/types/linkedin-backfill-person-files-job-payload.type';
import { attachLinkedinFilesToPersons } from 'src/logic-functions/utils/attach-linkedin-files-to-persons.util';
import { downloadTwentyFile } from 'src/logic-functions/utils/download-twenty-file.util';
import { enqueueLinkedinBackfillPersonFilesJob } from 'src/logic-functions/utils/enqueue-linkedin-backfill-person-files-job.util';
import { findLinkedinMessageAttachmentsPage } from 'src/logic-functions/utils/find-linkedin-message-attachments-page.util';
import { getLinkedinFilePersonIds } from 'src/logic-functions/utils/get-linkedin-file-person-ids.util';

type LinkedinBackfillPersonFilesResult = {
  status: 'COMPLETED' | 'CONTINUED';
  copiedFileCount: number;
};

export const linkedinBackfillPersonFilesHandler = async (
  payload: LinkedinBackfillPersonFilesJobPayload,
): Promise<LinkedinBackfillPersonFilesResult> => {
  const invokedAt = Date.now();
  const timeoutAtMs =
    invokedAt + LINKEDIN_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS * 1000;
  const fileDeadlineAtMs =
    timeoutAtMs - LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;
  const stopAtMs =
    timeoutAtMs - LINKEDIN_BACKFILL_PERSON_FILES_STOP_MARGIN_MILLISECONDS;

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
    const page = await findLinkedinMessageAttachmentsPage({
      importedBefore: payload.importedBefore,
      cursor,
    });

    for (const attachment of page.items) {
      if (Date.now() >= stopAtMs) {
        await enqueueLinkedinBackfillPersonFilesJob({
          importedBefore: payload.importedBefore,
          cursor,
          pageIndex: payload.pageIndex + 1,
        });
        console.log(
          `[linkedin] person files backfill: ${copiedFileCount} files copied, continuing in a new job`,
        );

        return { status: 'CONTINUED', copiedFileCount };
      }

      cursor = attachment.cursor;

      const channelHandle = attachment.messageChannelIds
        .map((channelId) => channelHandleById.get(channelId))
        .find(isDefined);
      const personIds = isDefined(channelHandle)
        ? getLinkedinFilePersonIds({
            participants: attachment.participants,
            channelHandle,
            // Every LinkedIn member is stored, so the recipient count tells a group apart
            isGroupChat: false,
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

        await attachLinkedinFilesToPersons({
          personIds,
          files: [{ filename: attachment.label, content }],
          deadlineAtMs: fileDeadlineAtMs,
        });
        copiedFileCount += 1;
      } catch (error) {
        console.warn(
          `[linkedin] person files backfill: ${attachment.label} not copied: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (!page.hasNextPage || page.items.length === 0) {
      console.log(
        `[linkedin] person files backfill completed: ${copiedFileCount} files copied`,
      );

      return { status: 'COMPLETED', copiedFileCount };
    }
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_BACKFILL_PERSON_FILES_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-backfill-person-files',
  description:
    'Adds the files of LinkedIn messages imported before files reached People to the Files of the contact they were shared with.',
  timeoutSeconds: LINKEDIN_BACKFILL_PERSON_FILES_TIMEOUT_SECONDS,
  // A retried page would copy its files onto the person a second time
  retryLimit: 0,
  handler: linkedinBackfillPersonFilesHandler,
});
