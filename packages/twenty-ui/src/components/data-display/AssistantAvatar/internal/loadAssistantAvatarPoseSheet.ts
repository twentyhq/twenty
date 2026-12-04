import { isNonEmptyString } from '@sniptt/guards';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import { loadAssistantAvatarPoseUrl } from './loadAssistantAvatarPoseUrl';

const loadedUrlByPath = new Map<string, string>();
const pendingByPath = new Map<string, Promise<boolean>>();
const reportedPaths = new Set<string>();

const decodePoseSheet = async (path: string) => {
  const url = await loadAssistantAvatarPoseUrl(path);
  if (!isNonEmptyString(url)) {
    throw new Error(doNotTranslate(`Missing avatar pose sheet at ${path}`));
  }

  const image = new Image();
  image.src = url;
  await image.decode();
  loadedUrlByPath.set(path, url);
};

const reportFailureOnce = (path: string, error: unknown) => {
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

export const getLoadedAssistantAvatarPoseSheetUrl = (path: string) =>
  loadedUrlByPath.get(path);

export const loadAssistantAvatarPoseSheet = (path: string) => {
  if (loadedUrlByPath.has(path)) {
    return Promise.resolve(true);
  }
  const pending = pendingByPath.get(path);
  if (pending) {
    return pending;
  }

  const promise = decodePoseSheet(path)
    .then(() => true)
    .catch((error) => {
      reportFailureOnce(path, error);
      return false;
    })
    .finally(() => pendingByPath.delete(path));
  pendingByPath.set(path, promise);
  return promise;
};
