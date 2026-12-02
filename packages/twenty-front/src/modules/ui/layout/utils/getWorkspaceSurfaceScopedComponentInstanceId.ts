import { isNonEmptyString } from '@sniptt/guards';

import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';

export const getWorkspaceSurfaceScopedComponentInstanceId = ({
  componentInstanceId,
  surfaceType,
  surfaceInstanceId,
  scope = 'side-panel',
}: {
  componentInstanceId: string;
  surfaceType: 'main' | 'side-panel';
  surfaceInstanceId: string;
  scope?: 'side-panel' | 'secondary-surfaces';
}) => {
  const shouldScopeId =
    scope === 'side-panel'
      ? surfaceType === 'side-panel'
      : surfaceInstanceId !== MAIN_CONTEXT_STORE_INSTANCE_ID;
  if (
    !shouldScopeId ||
    !isNonEmptyString(surfaceInstanceId) ||
    !isNonEmptyString(componentInstanceId) ||
    componentInstanceId === surfaceInstanceId ||
    componentInstanceId.endsWith(`-${surfaceInstanceId}`)
  ) {
    return componentInstanceId;
  }

  return `${componentInstanceId}-${surfaceInstanceId}`;
};
