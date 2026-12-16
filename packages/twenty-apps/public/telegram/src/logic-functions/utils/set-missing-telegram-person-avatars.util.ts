import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';

import { PERSON_AVATAR_FILE_FIELD_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  TELEGRAM_AVATAR_MAX_SIZE_BYTES,
  TELEGRAM_AVATAR_REQUEST_TIMEOUT_MILLISECONDS,
} from 'src/constants/telegram-attachments';
import { getUnipilePrivateDownloadRequest } from 'src/unipile/utils/get-unipile-private-download-request.util';
import { readStreamWithinSizeLimitOrThrow } from 'src/utils/read-stream-within-size-limit.util';

type PersonAvatarRecord = {
  id: string;
  avatarFile?: { fileId: string }[] | null;
};

type TelegramPersonAvatar = {
  personId: string;
  pictureUrl: string;
  isUnipileDownload?: boolean;
};

const PERSON_WITHOUT_AVATAR_FILTER = {
  or: [{ avatarFile: { is: 'NULL' as const } }, { avatarFile: { like: '[]' } }],
};

const findPersonIdsWithoutAvatar = async (
  personIds: string[],
): Promise<Set<string>> => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: { node: { id: true, avatarFile: { fileId: true } } },
    },
  });

  return new Set(
    (people?.edges ?? [])
      .map((edge: { node: PersonAvatarRecord }) => edge.node)
      .filter(
        (person: PersonAvatarRecord) =>
          !isNonEmptyArray(person.avatarFile ?? []),
      )
      .map((person: PersonAvatarRecord) => person.id),
  );
};

const getRemainingTimeSignal = (deadlineAtMs: number): AbortSignal =>
  AbortSignal.timeout(
    Math.max(
      Math.min(
        TELEGRAM_AVATAR_REQUEST_TIMEOUT_MILLISECONDS,
        deadlineAtMs - Date.now(),
      ),
      1,
    ),
  );

const createDeadlineBoundFetch =
  (deadlineAtMs: number) =>
  (input: RequestInfo | URL, init?: RequestInit): Promise<Response> =>
    fetch(input, { ...init, signal: getRemainingTimeSignal(deadlineAtMs) });

const downloadTelegramPicture = async ({
  pictureUrl,
  isUnipileDownload,
  deadlineAtMs,
}: {
  pictureUrl: string;
  isUnipileDownload?: boolean;
  deadlineAtMs: number;
}): Promise<{ content: Buffer; mimeType: string }> => {
  const { url, headers } = isUnipileDownload
    ? getUnipilePrivateDownloadRequest(pictureUrl)
    : { url: pictureUrl, headers: {} };
  const response = await fetch(url, {
    headers,
    signal: getRemainingTimeSignal(deadlineAtMs),
  });

  if (!response.ok || response.body === null) {
    throw new Error(`download failed with status ${response.status}`);
  }

  const mimeType = response.headers.get('content-type')?.split(';')[0] ?? '';

  if (!mimeType.startsWith('image/')) {
    await response.body.cancel();

    throw new Error(`unexpected content type ${mimeType}`);
  }

  return {
    content: await readStreamWithinSizeLimitOrThrow({
      stream: response.body,
      maxSizeBytes: TELEGRAM_AVATAR_MAX_SIZE_BYTES,
    }),
    mimeType,
  };
};

// Calls the upload mutations directly: the runtime client injected by the
// server may not expose the same uploadFile helper signature as the build SDK.
const uploadAvatarFile = async ({
  content,
  filename,
  deadlineAtMs,
}: {
  content: Buffer;
  filename: string;
  deadlineAtMs: number;
}): Promise<string> => {
  if (Date.now() >= deadlineAtMs) {
    throw new Error('job deadline reached before the upload');
  }

  const metadataClient = new MetadataApiClient({
    runAs: 'application',
    fetch: createDeadlineBoundFetch(deadlineAtMs),
  });

  const { createFileUpload } = await metadataClient.mutation({
    createFileUpload: {
      __args: {
        filename,
        size: content.byteLength,
        fileFolder: 'FilesField',
        fieldMetadataUniversalIdentifier:
          PERSON_AVATAR_FILE_FIELD_UNIVERSAL_IDENTIFIER,
      },
      fileId: true,
      uploadUrl: true,
      contentType: true,
    },
  });

  const uploadResponse = await fetch(createFileUpload.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': createFileUpload.contentType },
    body: new Uint8Array(content),
    signal: getRemainingTimeSignal(deadlineAtMs),
  });

  if (!uploadResponse.ok) {
    throw new Error(`upload failed with status ${uploadResponse.status}`);
  }

  const { completeFileUpload } = await metadataClient.mutation({
    completeFileUpload: {
      __args: { fileId: createFileUpload.fileId },
      id: true,
    },
  });

  return completeFileUpload.id;
};

const setPersonAvatar = async ({
  personId,
  pictureUrl,
  isUnipileDownload,
  deadlineAtMs,
}: TelegramPersonAvatar & { deadlineAtMs: number }): Promise<void> => {
  const { content, mimeType } = await downloadTelegramPicture({
    pictureUrl,
    isUnipileDownload,
    deadlineAtMs,
  });
  const filename = `telegram-avatar.${mimeType.replace('image/', '').replace('jpeg', 'jpg')}`;

  const fileId = await uploadAvatarFile({
    content,
    filename,
    deadlineAtMs,
  });

  const { updatePeople } = await new CoreApiClient({
    runAs: 'application',
    fetch: createDeadlineBoundFetch(deadlineAtMs),
  }).mutation({
    updatePeople: {
      __args: {
        filter: {
          and: [{ id: { eq: personId } }, PERSON_WITHOUT_AVATAR_FILTER],
        },
        data: { avatarFile: [{ fileId, label: filename }] },
      },
      id: true,
    },
  });

  if ((updatePeople ?? []).length === 0) {
    console.log(
      `[telegram] person ${personId} got an avatar during the sync, Telegram picture not set`,
    );

    return;
  }

  console.log(`[telegram] set the Telegram avatar of person ${personId}`);
};

export const setMissingTelegramPersonAvatars = async ({
  avatars,
  deadlineAtMs,
}: {
  avatars: TelegramPersonAvatar[];
  deadlineAtMs: number;
}): Promise<void> => {
  if (avatars.length === 0 || Date.now() >= deadlineAtMs) {
    return;
  }

  try {
    const personIdsWithoutAvatar = await findPersonIdsWithoutAvatar([
      ...new Set(avatars.map((avatar) => avatar.personId)),
    ]);

    for (const avatar of avatars) {
      if (!personIdsWithoutAvatar.has(avatar.personId)) {
        continue;
      }

      if (Date.now() >= deadlineAtMs) {
        console.warn(
          '[telegram] avatar import reached the job deadline, remaining avatars skipped',
        );

        return;
      }

      personIdsWithoutAvatar.delete(avatar.personId);

      try {
        await setPersonAvatar({ ...avatar, deadlineAtMs });
      } catch (error) {
        console.warn(
          `[telegram] could not set the avatar of person ${avatar.personId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  } catch (error) {
    console.warn(
      `[telegram] could not set missing person avatars: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
