import { styled } from '@linaria/react';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SIDE_PANEL_COMPONENT_INSTANCE_ID } from '@/side-panel/constants/SidePanelComponentInstanceId';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { PageLayoutIdContext } from '@/page-layout/contexts/PageLayoutIdContext';
import { useContext } from 'react';
import { isUndefined } from '@sniptt/guards';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

const StyledSidePanelContainer = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  max-height: 100%;
  min-height: 0;
`;

type SidePanelContainerProps = {
  children: React.ReactNode;
};

export const SidePanelContainer = ({ children }: SidePanelContainerProps) => {
  const commandMenuEditTarget = useAtomStateValue(
    commandMenuEditTargetSelector,
  );
  const contextStoreInstanceId =
    commandMenuEditTarget?.contextStoreInstanceId ??
    MAIN_CONTEXT_STORE_INSTANCE_ID;
  const inheritedLayoutId = useContext(PageLayoutIdContext);
  const editorLayoutId = commandMenuEditTarget?.pageLayoutId;
  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
    contextStoreInstanceId,
  );

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const objectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.id === contextStoreCurrentObjectMetadataItemId,
  );

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    contextStoreInstanceId,
  );

  const recordIndexId = getRecordIndexIdForMainContextStore({
    objectNamePlural: objectMetadataItem?.namePlural ?? '',
    viewId: contextStoreCurrentViewId ?? '',
    contextStoreInstanceId,
  });

  return (
    <RecordComponentInstanceContextsWrapper componentInstanceId={recordIndexId}>
      <ContextStoreComponentInstanceContext.Provider
        value={{ instanceId: contextStoreInstanceId }}
      >
        <CommandMenuComponentInstanceContext.Provider
          value={{ instanceId: SIDE_PANEL_COMPONENT_INSTANCE_ID }}
        >
          <PageLayoutIdContext.Provider
            value={
              isUndefined(editorLayoutId) ? inheritedLayoutId : editorLayoutId
            }
          >
            <StyledSidePanelContainer>{children}</StyledSidePanelContainer>
          </PageLayoutIdContext.Provider>
        </CommandMenuComponentInstanceContext.Provider>
      </ContextStoreComponentInstanceContext.Provider>
    </RecordComponentInstanceContextsWrapper>
  );
};
