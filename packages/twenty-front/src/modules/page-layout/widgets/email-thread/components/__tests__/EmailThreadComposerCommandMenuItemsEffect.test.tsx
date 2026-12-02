import { render } from '@testing-library/react';
import { createStore, Provider } from 'jotai';

import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { SPLIT_VIEW_SECOND_PANE_INSTANCE_ID } from '@/object-record/record-split-view/constants/SplitViewSecondPaneInstanceId';
import { EmailThreadComposerCommandMenuItemsEffect } from '@/page-layout/widgets/email-thread/components/EmailThreadComposerCommandMenuItemsEffect';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';

it('keeps the first composer’s commands registered when the second composer closes', () => {
  const store = createStore();
  const firstCommands = [{ id: 'send', label: 'Send', onClick: jest.fn() }];
  const secondCommands = [{ id: 'send', label: 'Send', onClick: jest.fn() }];
  const getCommands = (surfaceId: string) =>
    store.get(
      recordShowPageWidgetHeaderCommandMenuItemsFamilyState.atomFamily(
        surfaceId,
      ),
    );
  const first = (
    <EmailThreadComposerCommandMenuItemsEffect
      commandMenuItems={firstCommands}
    />
  );

  const { rerender } = render(
    <Provider store={store}>
      {first}
      <WorkspaceSurfaceContext.Provider
        value={{
          type: 'main',
          instanceId: SPLIT_VIEW_SECOND_PANE_INSTANCE_ID,
          ownsRouteLocation: false,
        }}
      >
        <EmailThreadComposerCommandMenuItemsEffect
          commandMenuItems={secondCommands}
        />
      </WorkspaceSurfaceContext.Provider>
    </Provider>,
  );

  expect(getCommands(MAIN_CONTEXT_STORE_INSTANCE_ID)).toBe(firstCommands);
  expect(getCommands(SPLIT_VIEW_SECOND_PANE_INSTANCE_ID)).toBe(secondCommands);

  rerender(<Provider store={store}>{first}</Provider>);

  expect(getCommands(MAIN_CONTEXT_STORE_INSTANCE_ID)).toBe(firstCommands);
  expect(getCommands(SPLIT_VIEW_SECOND_PANE_INSTANCE_ID)).toEqual([]);
});
