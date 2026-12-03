import { INITIAL_PANE_PAGE_INSTANCE_ID } from '@/pane-page/constants/InitialPanePageInstanceId';
import { createContext } from 'react';

export type WorkspaceSurfaceContextValue = {
  type: 'main' | 'side-panel';
  instanceId: string;
  // Present only when a routed surface owns flow-local editor and UI state.
  routedFlowStateScopeId?: string;
  ownsRouteLocation: boolean;
};

export const WorkspaceSurfaceContext =
  createContext<WorkspaceSurfaceContextValue>({
    type: 'main',
    instanceId: INITIAL_PANE_PAGE_INSTANCE_ID,
    ownsRouteLocation: true,
  });
