import { styled } from '@linaria/react';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { SIDE_PANEL_COMPONENT_INSTANCE_ID } from '@/side-panel/constants/SidePanelComponentInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { mainRecordIndexIdComponentSelector } from '@/object-record/record-index/states/selectors/mainRecordIndexIdComponentSelector';
import { RecordComponentInstanceContextsWrapper } from '@/object-record/components/RecordComponentInstanceContextsWrapper';
import { getRecordIndexIdForMainContextStore } from '@/object-record/record-index/utils/getRecordIndexIdForMainContextStore';
import { commandMenuEditTargetSelector } from '@/command-menu-item/edit/states/commandMenuEditTargetSelector';
import { PageLayoutIdContext } from '@/page-layout/contexts/PageLayoutIdContext';
import { useContext } from 'react';
import { isUndefined } from '@sniptt/guards';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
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
  const { contextStoreInstanceId, pageLayoutId: editorLayoutId } =
    useAtomStateValue(commandMenuEditTargetSelector);
  const inheritedLayoutId = useContext(PageLayoutIdContext);
  const recordIndexId = useAtomComponentSelectorValue(
    mainRecordIndexIdComponentSelector,
    contextStoreInstanceId,
  );

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    contextStoreInstanceId,
  );

  const recordContextInstanceId =
    recordIndexId ??
    getRecordIndexIdForMainContextStore({
      objectNamePlural: '',
      viewId: contextStoreCurrentViewId,
      contextStoreInstanceId,
    });

  return (
    <RecordComponentInstanceContextsWrapper
      componentInstanceId={recordContextInstanceId}
    >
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
