'use client';

import { isDefined } from 'twenty-shared/utils';

import { styled } from '@linaria/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useAsyncResource } from '../engine/use-async-resource';
import { useVisualRuntime } from '../engine/use-visual-runtime';
import {
  loadGlbGeometry,
  type LoadGlbGeometryOptions,
} from '../three-runtime/load-glb-geometry';
import {
  type HalftoneModelStack,
  stackGeometry,
} from '../three-runtime/stack-geometry';
import { createBandSession } from './create-band-session';
import { createHalftoneSession } from './create-halftone-session';
import { type HalftoneInitialPose } from './halftone-interaction-state';
import {
  resolveHalftoneSettings,
  type HalftoneSceneSettingsOverrides,
} from './halftone-settings';

const SceneContainer = styled.div`
  height: 100%;
  width: 100%;
`;

type HalftoneSceneSession = { dispose: () => void; render?: () => void };

export type HalftoneModelSceneProps = {
  modelUrl: string;
  settings: HalftoneSceneSettingsOverrides;
  initialPose?: HalftoneInitialPose & { timeElapsed?: number };
  geometryOptions?: LoadGlbGeometryOptions;
  stack?: HalftoneModelStack;
  onFirstFrame?: () => void;
};

export function HalftoneModelScene({
  modelUrl,
  settings,
  initialPose,
  geometryOptions,
  stack,
  onFirstFrame,
}: HalftoneModelSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useVisualRuntime();

  const loader = useCallback(
    () => loadGlbGeometry(modelUrl, geometryOptions),
    // geometryOptions is a config record with stable identity per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modelUrl],
  );
  const loadedGeometry = useAsyncResource(loader);
  const stacked = useMemo(
    () =>
      isDefined(loadedGeometry) && isDefined(stack)
        ? stackGeometry(loadedGeometry, stack)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loadedGeometry],
  );
  const geometry = stacked?.geometry ?? loadedGeometry;
  const visibleCopies = stack?.visible;

  const [hasFrame, setHasFrame] = useState(false);
  const handleFirstFrame = useCallback(() => {
    setHasFrame(true);
    onFirstFrame?.();
  }, [onFirstFrame]);

  const sessionRef = useRef<HalftoneSceneSession | null>(null);

  useEffect(() => {
    if (!isDefined(stacked) || !isDefined(visibleCopies)) {
      return;
    }
    if (reducedMotion) {
      stacked.setVisible(visibleCopies, false);
      sessionRef.current?.render?.();
      return;
    }
    if (hasFrame) {
      stacked.setVisible(visibleCopies, true);
    }
  }, [stacked, visibleCopies, hasFrame, reducedMotion]);

  useEffect(() => () => stacked?.dispose(), [stacked]);

  useEffect(() => {
    const container = containerRef.current;
    if (container === null || geometry === null) {
      return;
    }

    const resolved = resolveHalftoneSettings(settings);
    let cancelled = false;
    let session: HalftoneSceneSession | null = null;

    void Promise.resolve(
      resolved.halftone.variant === 'rows'
        ? createHalftoneSession({
            container,
            geometry,
            settings: resolved,
            initialPose,
            onFirstFrame: handleFirstFrame,
            reducedMotion,
          })
        : createBandSession({
            container,
            geometry,
            settings: resolved,
            initialPose,
            onFirstFrame: handleFirstFrame,
            reducedMotion,
          }),
    ).then((createdSession) => {
      if (cancelled) {
        createdSession?.dispose();
        return;
      }
      session = createdSession;
      sessionRef.current = createdSession;
    });

    return () => {
      cancelled = true;
      sessionRef.current = null;
      session?.dispose();
    };
    // settings/initialPose are config records owned by the section; their
    // identity is stable for the life of the mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geometry, handleFirstFrame, reducedMotion]);

  return <SceneContainer ref={containerRef} />;
}
