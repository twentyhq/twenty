'use client';

import { styled } from '@linaria/react';
import { useEffect, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';

import {
  createDotGlobeSession,
  type DotGlobeSessionOptions,
} from './create-dot-globe-session';

const SceneContainer = styled.div`
  height: 100%;
  width: 100%;
`;

export type DotGlobeSceneProps = {
  options: DotGlobeSessionOptions;
};

export function DotGlobeScene({ options }: DotGlobeSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!isDefined(container)) {
      return;
    }

    return createDotGlobeSession(container, options);
  }, [options]);

  return <SceneContainer ref={containerRef} />;
}
