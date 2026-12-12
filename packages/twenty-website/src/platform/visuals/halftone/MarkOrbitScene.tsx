'use client';

import { styled } from '@linaria/react';
import { useEffect, useRef, type RefObject } from 'react';

import { useVisualRuntime } from '../engine/use-visual-runtime';
import {
  createMarkOrbitSession,
  type MarkOrbitSessionOptions,
} from './create-mark-orbit-session';

const SceneContainer = styled.div`
  height: 100%;
  width: 100%;
`;

export type MarkOrbitSceneProps = Omit<
  MarkOrbitSessionOptions,
  'canvasContainer' | 'reducedMotion'
> & {
  frameRef: RefObject<HTMLElement | null>;
};

export function MarkOrbitScene({
  frameRef,
  rings,
  slots,
  apps,
  labelRefs,
  markModelFill,
  readLogoInk,
}: MarkOrbitSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { reducedMotion } = useVisualRuntime();

  useEffect(() => {
    const frame = frameRef.current;
    const container = containerRef.current;
    if (frame === null || container === null) {
      return;
    }

    return createMarkOrbitSession(frame, {
      rings,
      slots,
      apps,
      labelRefs,
      markModelFill,
      readLogoInk,
      canvasContainer: container,
      reducedMotion,
    });
  }, [
    frameRef,
    rings,
    slots,
    apps,
    labelRefs,
    markModelFill,
    readLogoInk,
    reducedMotion,
  ]);

  return <SceneContainer ref={containerRef} />;
}
