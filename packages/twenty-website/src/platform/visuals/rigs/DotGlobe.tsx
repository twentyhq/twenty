'use client';

import dynamic from 'next/dynamic';

import { type DotGlobeSessionOptions } from '../halftone/create-dot-globe-session';
import { VisualMount } from '../engine/VisualMount';

const DotGlobeScene = dynamic(
  () =>
    import('../halftone/DotGlobeScene').then((module) => module.DotGlobeScene),
  { ssr: false },
);

export type DotGlobeProps = {
  options: DotGlobeSessionOptions;
  priority?: boolean;
  reducedMotionMode?: 'poster' | 'designed';
};

export function DotGlobe({
  options,
  priority = false,
  reducedMotionMode = 'designed',
}: DotGlobeProps) {
  return (
    <VisualMount priority={priority} reducedMotion={reducedMotionMode}>
      <DotGlobeScene options={options} />
    </VisualMount>
  );
}
