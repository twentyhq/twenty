import { useEffect } from 'react';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { LazyFrontComponentRenderer } from '@/front-components/components/LazyFrontComponentRenderer';
import { frontComponentsSelector } from '@/front-components/states/frontComponentsSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const FrontComponentRendererPreloadEffect = () => {
  const frontComponents = useAtomStateValue(frontComponentsSelector);

  const doesWorkspaceHaveFrontComponents = isNonEmptyArray(frontComponents);

  useEffect(() => {
    if (doesWorkspaceHaveFrontComponents) {
      LazyFrontComponentRenderer.preload();
    }
  }, [doesWorkspaceHaveFrontComponents]);

  return null;
};
