import { isNonEmptyString } from '@sniptt/guards';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { loadAssistantAvatarPoseUrl } from './loadAssistantAvatarPoseUrl';

const loadedUrlByPath = new Map<string, string>();
const pendingByPath = new Map<string, Promise<string | undefined>>();
const reportedPaths = new Set<string>();

const decodePoseSheetOrThrow = async (path: string) => {
  const url = await loadAssistantAvatarPoseUrl(path);
  if (!isNonEmptyString(url)) {
    throw new Error(doNotTranslate(`Missing avatar pose sheet at ${path}`));
  }

  const image = new Image();
  image.src = url;
  await image.decode();
  loadedUrlByPath.set(path, url);
  return url;
};

const reportFailureOnce = ({
  path,
  error,
}: {
  path: string;
  error: unknown;
}) => {
  if (reportedPaths.has(path)) {
    return;
  }
  reportedPaths.add(path);
  // oxlint-disable-next-line no-console
  console.warn(
    doNotTranslate(
      `AssistantAvatar: the pose sheet ${path} did not load, the avatar stays flat.`,
    ),
    error,
  );
};

export const loadAssistantAvatarPoseSheet = (
  path: string,
): Promise<string | undefined> => {
  const loadedUrl = loadedUrlByPath.get(path);
  if (isDefined(loadedUrl)) {
    return Promise.resolve(loadedUrl);
  }
  const pending = pendingByPath.get(path);
  if (isDefined(pending)) {
    return pending;
  }

  const promise = decodePoseSheetOrThrow(path)
    .catch((error) => {
      reportFailureOnce({ path, error });
      return undefined;
    })
    .finally(() => pendingByPath.delete(path));
  pendingByPath.set(path, promise);
  return promise;
};
