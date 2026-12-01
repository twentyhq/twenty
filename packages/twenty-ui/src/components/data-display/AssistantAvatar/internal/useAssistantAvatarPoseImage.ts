import { useForcedRerendering } from '@base-ui/utils/useForcedRerendering';
import { useEffect } from 'react';

import { type AssistantAvatarShape } from '../types/AssistantAvatarShape';

const loaders = import.meta.glob<string>('./assets/pose-*.webp', {
  import: 'default',
  query: '?url',
});
const loaded = new Map<AssistantAvatarShape, string>();
const pending = new Map<AssistantAvatarShape, Promise<void>>();

const loadPose = async (shape: AssistantAvatarShape) => {
  if (loaded.has(shape)) return;
  const existing = pending.get(shape);
  if (existing) return existing;

  const load = loaders[`./assets/pose-${shape}.webp`];
  if (!load) throw new Error(`Missing avatar pose sheet for ${shape}`);

  const promise = load()
    .then(async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      loaded.set(shape, url);
    })
    .finally(() => pending.delete(shape));
  pending.set(shape, promise);
  return promise;
};

export const useAssistantAvatarPoseImage = (
  shape: AssistantAvatarShape,
  enabled: boolean,
) => {
  const rerender = useForcedRerendering();
  const poseImage = enabled ? loaded.get(shape) : undefined;

  useEffect(() => {
    if (!enabled || poseImage) return;
    let active = true;
    void loadPose(shape)
      .then(() => {
        if (active) rerender();
      })
      .catch(() => {
        // The front artwork stays visible if the pose artwork cannot load.
      });
    return () => {
      active = false;
    };
  }, [shape, enabled, poseImage, rerender]);

  return poseImage;
};
