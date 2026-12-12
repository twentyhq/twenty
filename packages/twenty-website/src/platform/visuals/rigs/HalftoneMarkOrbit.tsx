'use client';

import dynamic from 'next/dynamic';

import { type MarkOrbitSceneProps } from '../halftone/MarkOrbitScene';
import { VisualMount } from '../engine/VisualMount';

const MarkOrbitScene = dynamic(
  () =>
    import('../halftone/MarkOrbitScene').then(
      (module) => module.MarkOrbitScene,
    ),
  { ssr: false },
);

export type HalftoneMarkOrbitProps = MarkOrbitSceneProps;

export function HalftoneMarkOrbit(props: HalftoneMarkOrbitProps) {
  return (
    <VisualMount detachFromLayout reducedMotion="designed">
      <MarkOrbitScene {...props} />
    </VisualMount>
  );
}
