import { useEffect, useReducer } from 'react';

import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

import { type AssistantAvatarShape } from '../types/AssistantAvatarShape';
import { loadAssistantAvatarPoseUrl } from './loadAssistantAvatarPoseUrl';

const loaded = new Map<string, string>();
const pending = new Map<string, Promise<void>>();

const loadPose = async (path: string) => {
  if (loaded.has(path)) {
    return;
  }
  const existing = pending.get(path);
  if (existing) {
    return existing;
  }

  const promise = loadAssistantAvatarPoseUrl(path)
    .then(async (url) => {
      if (!url) {
        throw new Error(doNotTranslate(`Missing avatar pose sheet at ${path}`));
      }

      const image = new Image();
      image.src = url;
      await image.decode();
      loaded.set(path, url);
    })
    .finally(() => pending.delete(path));
  pending.set(path, promise);
  return promise;
};

export const useAssistantAvatarPoseImage = (
  shape: AssistantAvatarShape,
  usesSmallPose: boolean,
  enabled: boolean,
) => {
  const [, rerender] = useReducer((count: number) => count + 1, 0);
  const path = `./assets/pose-${shape}${usesSmallPose ? '-small' : ''}.webp`;
  const poseImage = enabled ? loaded.get(path) : undefined;

  useEffect(() => {
    if (!enabled || poseImage) {
      return;
    }
    let active = true;
    void loadPose(path)
      .then(() => {
        if (active) {
          rerender();
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [path, enabled, poseImage, rerender]);

  return poseImage;
};
