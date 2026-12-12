import { CoreApiClient } from 'twenty-client-sdk/core';
import { uploadMessageAttachment } from 'twenty-sdk/logic-function';

import { type WhatsappAttachmentFile } from 'src/logic-functions/types/whatsapp-attachment-file.type';
import { buildPersonFileAttachmentId } from 'src/logic-functions/utils/build-person-file-attachment-id.util';

const getRemainingTimeSignal = (deadlineAtMs: number): AbortSignal =>
  AbortSignal.timeout(Math.max(deadlineAtMs - Date.now(), 1));

const createCoreApiClient = (deadlineAtMs: number) =>
  new CoreApiClient({
    runAs: 'application',
    fetch: (input: RequestInfo | URL, init?: RequestInit) =>
      fetch(input, { ...init, signal: getRemainingTimeSignal(deadlineAtMs) }),
  });

const warnFileNotAdded = ({
  subject,
  personId,
  error,
}: {
  subject: string;
  personId: string;
  error: unknown;
}) =>
  console.warn(
    `[whatsapp] ${subject} not added to person ${personId}: ${error instanceof Error ? error.message : String(error)}`,
  );

const findExistingAttachmentIds = async ({
  ids,
  deadlineAtMs,
}: {
  ids: string[];
  deadlineAtMs: number;
}): Promise<Set<string>> => {
  const { attachments } = await createCoreApiClient(deadlineAtMs).query({
    attachments: {
      __args: { filter: { id: { in: ids } }, first: ids.length },
      edges: { node: { id: true } },
    },
  });

  return new Set(
    (attachments?.edges ?? []).map(
      ({ node }: { node: { id: string } }) => node.id,
    ),
  );
};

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
    if (Date.now() >= deadlineAtMs) {
      console.warn(
        `[whatsapp] file import onto person ${personId} reached the job deadline, remaining files skipped`,
      );

      return;
    }

    const filesWithIds = await Promise.all(
      files.map(async (file) => ({
        ...file,
        id: await buildPersonFileAttachmentId({
          sourceKey: file.sourceKey,
          personId,
        }),
      })),
    );

    try {
      const existingIds = await findExistingAttachmentIds({
        ids: filesWithIds.map(({ id }) => id),
        deadlineAtMs,
      });
      const attachmentsToCreate: {
        id: string;
        name: string;
        file: { fileId: string; label: string }[];
        targetPersonId: string;
      }[] = [];

      for (const { id, filename, content } of filesWithIds) {
        if (existingIds.has(id) || Date.now() >= deadlineAtMs) {
          continue;
        }

        try {
          const { fileId, label } = await uploadMessageAttachment({
            filename,
            content: new Uint8Array(content),
            signal: getRemainingTimeSignal(deadlineAtMs),
          });

          attachmentsToCreate.push({
            id,
            name: label,
            file: [{ fileId, label }],
            targetPersonId: personId,
          });
        } catch (error) {
          warnFileNotAdded({ subject: `file ${filename}`, personId, error });
        }
      }

      if (attachmentsToCreate.length === 0 || Date.now() >= deadlineAtMs) {
        continue;
      }

      await createCoreApiClient(deadlineAtMs).mutation({
        createAttachments: {
          __args: { data: attachmentsToCreate, upsert: true },
          id: true,
        },
      });
    } catch (error) {
      warnFileNotAdded({ subject: 'files', personId, error });
    }
  }
};
