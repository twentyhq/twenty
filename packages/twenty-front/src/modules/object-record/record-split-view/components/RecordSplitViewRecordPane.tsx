import { styled } from '@linaria/react';
import { Suspense } from 'react';

import { RouteContextStoreProviderEffect } from '@/context-store/components/RouteContextStoreProviderEffect';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { RecordShowRouteContent } from '@/object-record/record-show/components/RecordShowRouteContent';
import { RECORD_SPLIT_VIEW_RECORD_CONTEXT_STORE_INSTANCE_ID } from '@/object-record/record-split-view/constants/RecordSplitViewRecordContextStoreInstanceId';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const StyledRecordPane = styled.div`
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;
`;

type RecordSplitViewRecordPaneProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  objectRecordId: string;
};

export const RecordSplitViewRecordPane = ({
  objectMetadataItem,
  objectRecordId,
}: RecordSplitViewRecordPaneProps) => {
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  return (
    <StyledRecordPane>
      <ContextStoreComponentInstanceContext.Provider
        value={{
          instanceId: RECORD_SPLIT_VIEW_RECORD_CONTEXT_STORE_INSTANCE_ID,
        }}
      >
        <RouteContextStoreProviderEffect
          viewId={contextStoreCurrentViewId}
          objectMetadataItem={objectMetadataItem}
          isRecordIndexPage={false}
          isRecordShowPage
          isStandalonePage={false}
          isSettingsPage={false}
        />
        <Suspense fallback={null}>
          <RecordShowRouteContent
            objectNameSingular={objectMetadataItem.nameSingular}
            objectRecordId={objectRecordId}
          />
        </Suspense>
      </ContextStoreComponentInstanceContext.Provider>
    </StyledRecordPane>
  );
};
