import {
  type Location,
  type NonIndexRouteObject,
  type Params,
} from 'react-router-dom';

import { type SplitViewPaneLocations } from '@/app/routing/split-view/types/SplitViewPaneLocations';

export type WorkspaceSurfaceType = 'main' | 'side-panel';

export type WorkspaceRouteHandle = {
  workspaceSurfaces: readonly WorkspaceSurfaceType[];
  getSplitViewDetailPath?: (
    args: SplitViewPaneLocations & { params: Params },
  ) => string | undefined;
  isLocationExpandableFromSidePanel?:
    | boolean
    | ((args: { location: Partial<Location> | string }) => boolean);
};

export type WorkspaceRouteObject = Omit<
  NonIndexRouteObject,
  'children' | 'handle'
> & {
  children?: WorkspaceRouteObject[];
  handle?: WorkspaceRouteHandle;
};
