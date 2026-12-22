import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { RecordIndexContextProvider } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexContextValue } from '@/object-record/record-index/hooks/useRecordIndexContextValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { ViewComponentInstanceContext } from '@/views/states/contexts/ViewComponentInstanceContext';
import { viewSettingsPageComponentState } from '@/views/view-settings/states/viewSettingsPageComponentState';

type SidePanelViewSettingsRecordIndexContextsProps = {
  viewId: string;
  recordIndexId: string;
  children: ReactNode;
};

const SidePanelViewSettingsRecordIndexContexts = ({
  viewId,
  recordIndexId,
  children,
}: SidePanelViewSettingsRecordIndexContextsProps) => {
  const { currentView } = useGetCurrentViewOnly();
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const recordIndexContextValue = useRecordIndexContextValue({
    recordIndexId,
    objectMetadataItem,
  });

  // The page closes itself one commit after its view stops being the open one
  if (currentView?.id !== viewId) {
    return null;
  }

  return (
    <RecordIndexContextProvider value={recordIndexContextValue}>
      <ViewComponentInstanceContext.Provider
        value={{ instanceId: recordIndexId }}
      >
        <RecordComponentInstanceContextsWrapper
          componentInstanceId={recordIndexId}
        >
          {children}
        </RecordComponentInstanceContextsWrapper>
      </ViewComponentInstanceContext.Provider>
    </RecordIndexContextProvider>
  );
};

type SidePanelViewSettingsContextsProps = {
  children: ReactNode;
};

export const SidePanelViewSettingsContexts = ({
  children,
}: SidePanelViewSettingsContextsProps) => {
  const viewSettingsPage = useAtomComponentStateValue(
    viewSettingsPageComponentState,
  );

  if (!isDefined(viewSettingsPage)) {
    return null;
  }

  return (
    <ContextStoreComponentInstanceContext.Provider
      value={{ instanceId: viewSettingsPage.contextStoreInstanceId }}
    >
      <SidePanelViewSettingsRecordIndexContexts
        viewId={viewSettingsPage.viewId}
        recordIndexId={viewSettingsPage.recordIndexId}
      >
        {children}
      </SidePanelViewSettingsRecordIndexContexts>
    </ContextStoreComponentInstanceContext.Provider>
  );
};
