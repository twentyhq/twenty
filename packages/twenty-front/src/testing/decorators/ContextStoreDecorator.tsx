import { type Decorator } from '@storybook/react-vite';
import { useEffect, useState } from 'react';

import { INITIAL_PANE_PAGE_INSTANCE_ID } from '@/pane-page/constants/InitialPanePageInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { isUndefined } from '@sniptt/guards';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

export const ContextStoreDecorator: Decorator = (Story, context) => {
  const { contextStore } = context.parameters;

  let componentInstanceId = contextStore?.componentInstanceId;

  if (isUndefined(componentInstanceId)) {
    componentInstanceId = INITIAL_PANE_PAGE_INSTANCE_ID;
  }

  const setContextStoreCurrentObjectMetadataItemId = useSetAtomComponentState(
    contextStoreCurrentObjectMetadataItemIdComponentState,
    componentInstanceId,
  );

  const [isLoaded, setIsLoaded] = useState(false);

  const objectMetadataItem = getMockObjectMetadataItemOrThrow('company');

  useEffect(() => {
    setContextStoreCurrentObjectMetadataItemId(objectMetadataItem.id);
    setIsLoaded(true);
  }, [setContextStoreCurrentObjectMetadataItemId, objectMetadataItem]);

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={{ instanceId: componentInstanceId }}
    >
      {isLoaded && <Story />}
    </ContextStoreComponentInstanceContext.Provider>
  );
};
