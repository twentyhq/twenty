import { Children, isValidElement, type ReactNode } from 'react';

import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { getWorkspaceRouteObjectsForSurface } from '@/app/routing/utils/getWorkspaceRouteObjectsForSurface';
import { RouteContextStoreEffects } from '@/context-store/components/RouteContextStoreEffects';

const containsRouteContextStoreEffects = (node: ReactNode): boolean =>
  Children.toArray(node).some(
    (child) =>
      isValidElement(child) &&
      (child.type === RouteContextStoreEffects ||
        containsRouteContextStoreEffects(
          (child.props as { children?: ReactNode }).children,
        )),
  );

const routeObjects: WorkspaceRouteObject[] = [
  {
    path: '/objects/:objectNamePlural',
    element: <div>index</div>,
    handle: { workspaceSurfaces: ['main', 'side-panel'] },
  },
  {
    path: '/settings/*',
    element: <div>settings</div>,
    handle: { workspaceSurfaces: ['main', 'side-panel'] },
  },
];

describe('getWorkspaceRouteObjectsForSurface', () => {
  it('leaves main-surface route elements without route context store effects', () => {
    const mainRouteObjects = getWorkspaceRouteObjectsForSurface(
      routeObjects,
      'main',
    );

    expect(mainRouteObjects).toHaveLength(2);
    expect(
      mainRouteObjects.some((routeObject) =>
        containsRouteContextStoreEffects(routeObject.element),
      ),
    ).toBe(false);
  });

  it('wraps side-panel route elements with route context store effects', () => {
    const sidePanelRouteObjects = getWorkspaceRouteObjectsForSurface(
      routeObjects,
      'side-panel',
    );

    expect(sidePanelRouteObjects).toHaveLength(2);
    expect(
      sidePanelRouteObjects.every((routeObject) =>
        containsRouteContextStoreEffects(routeObject.element),
      ),
    ).toBe(true);
  });
});
