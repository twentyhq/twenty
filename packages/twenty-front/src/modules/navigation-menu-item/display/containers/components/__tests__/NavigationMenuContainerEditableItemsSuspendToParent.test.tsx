import { render, screen } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { Suspense } from 'react';
import { NavigationMenuItemType } from 'twenty-shared/types';

import { NavigationMenuContainerEditableItems } from '@/navigation-menu-item/display/containers/components/NavigationMenuContainerEditableItems';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

jest.mock(
  '@/navigation-menu-item/display/sections/workspace/components/WorkspaceSectionListDndKit',
  () => ({
    WorkspaceSectionListDndKit: () => <div>Drag and drop list</div>,
  }),
);
jest.mock(
  '@/navigation-menu-item/display/components/NavigationMenuItemDisplay',
  () => ({
    NavigationMenuItemDisplay: ({ item }: { item: NavigationMenuItem }) => (
      <div data-testid="entry">{item.name}</div>
    ),
  }),
);
jest.mock(
  '@/navigation-menu-item/edit/hooks/useEditModeNavigationMenuItemClick',
  () => ({ useEditModeNavigationMenuItemClick: () => jest.fn() }),
);

describe('NavigationMenuContainerEditableItems suspending to its parent', () => {
  it('shows the parent fallback instead of its own while the drag and drop list loads', () => {
    render(
      <JotaiProvider store={createStore()}>
        <Suspense fallback={<div>Read-only sidebar</div>}>
          <NavigationMenuContainerEditableItems
            containerId={null}
            topLevelItems={[
              {
                __typename: 'NavigationMenuItem',
                id: 'Companies',
                name: 'Companies',
                type: NavigationMenuItemType.OBJECT,
                position: 0,
                isActive: true,
                createdAt: '2026-01-01',
                updatedAt: '2026-01-01',
              },
            ]}
            folderChildrenById={new Map()}
            shouldSuspendToParent
          />
        </Suspense>
      </JotaiProvider>,
    );

    expect(screen.getByText('Read-only sidebar')).toBeInTheDocument();
    expect(screen.queryByTestId('entry')).not.toBeInTheDocument();
  });
});
