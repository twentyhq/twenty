import { WorkspaceRoutes } from '@/app/routing/components/WorkspaceRoutes';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { type Path } from 'react-router-dom';

type SplitViewSecondPaneProps = {
  location: Path;
};

export const SplitViewSecondPane = ({ location }: SplitViewSecondPaneProps) => (
  <ContextStoreComponentInstanceContext.Provider
    value={{ instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID }}
  >
    <WorkspaceRoutes location={location} />
  </ContextStoreComponentInstanceContext.Provider>
);
