import { useForcedRerendering } from '@base-ui/utils/useForcedRerendering';
import { useEffect } from 'react';

import { type AssistantAvatarShape } from '../types/AssistantAvatarShape';

const loaders = import.meta.glob<string>('./assets/pose-*.webp', {
  import: 'default',
  query: '?url',
});
const loaded = new Map<string, string>();
const pending = new Map<string, Promise<void>>();

const loadPose = async (path: string) => {
  if (loaded.has(path)) return;
  const existing = pending.get(path);
  if (existing) return existing;

  const load = loaders[path];
  if (!load) throw new Error(`Missing avatar pose sheet at ${path}`);

  const promise = load()
    .then(async (url) => {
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
  isSmall: boolean,
  enabled: boolean,
) => {
  const rerender = useForcedRerendering();
  const path = `./assets/pose-${shape}${isSmall ? '-small' : ''}.webp`;
  const poseImage = enabled ? loaded.get(path) : undefined;

  useEffect(() => {
    if (!enabled || poseImage) return;
    let active = true;
    void loadPose(path)
      .then(() => {
        if (active) rerender();
      })
      .catch(() => {
        // The front artwork stays visible if the pose artwork cannot load.
      });
    return () => {
      active = false;
    };
  }, [path, enabled, poseImage, rerender]);

  return poseImage;
};
