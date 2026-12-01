import { useEffect, useState } from 'react';

import { useMediaQuery } from '@ui/utilities/responsive/hooks/useMediaQuery';

import { type AssistantAvatarShape } from '../types/AssistantAvatarShape';

const loaders = import.meta.glob<string>('./assets/pose-*.webp', {
  import: 'default',
  query: '?url',
});
const loaded = new Map<AssistantAvatarShape, string>();
const pending = new Map<AssistantAvatarShape, Promise<string>>();

const loadPose = (shape: AssistantAvatarShape) => {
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
      return url;
    })
    .finally(() => pending.delete(shape));
  pending.set(shape, promise);
  return promise;
};

export const useAssistantAvatarPoseImage = (
  shape: AssistantAvatarShape,
  enabled: boolean,
) => {
  const allowsMotion = useMediaQuery('(prefers-reduced-motion: no-preference)');
  const [ready, setReady] = useState<{
    shape: AssistantAvatarShape;
    url: string;
  }>();
  useEffect(() => {
    if (!enabled || !allowsMotion || loaded.has(shape)) return;
    let active = true;
    void loadPose(shape)
      .then((url) => {
        if (active) setReady({ shape, url });
      })
      .catch(() => {
        // The front artwork stays visible if the pose artwork cannot load.
      });
    return () => {
      active = false;
    };
  }, [shape, enabled, allowsMotion]);

  return enabled && allowsMotion
    ? ready?.shape === shape
      ? ready.url
      : loaded.get(shape)
    : undefined;
};
