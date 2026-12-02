import { createStore } from 'jotai';

import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { registerWidgetCommandMenuItems } from '@/command-menu-item/utils/registerWidgetCommandMenuItems';
import { sidePanelWidgetFooterCommandMenuItemsState } from '@/ui/layout/side-panel/states/sidePanelWidgetFooterCommandMenuItemsState';

it('keeps the active composer’s commands in each pane and the panel footer', () => {
  const store = createStore();
  const firstPane = { type: 'main', instanceId: 'first' } as const;
  const secondPane = { type: 'main', instanceId: 'second' } as const;
  const sidePanel = { type: 'side-panel', instanceId: 'panel-page' } as const;
  const reply = [{ id: 'reply', label: 'Reply', onClick: jest.fn() }];
  const send = [{ id: 'send', label: 'Send', onClick: jest.fn() }];
  const commandsIn = (instanceId: string) =>
    store.get(
      recordShowPageWidgetHeaderCommandMenuItemsFamilyState.atomFamily(
        instanceId,
      ),
    );

  const closeFirstComposer = registerWidgetCommandMenuItems({
    store,
    surface: firstPane,
    commandMenuItems: reply,
  });
  const closeSecondComposer = registerWidgetCommandMenuItems({
    store,
    surface: secondPane,
    commandMenuItems: send,
  });
  registerWidgetCommandMenuItems({
    store,
    surface: sidePanel,
    commandMenuItems: reply,
  });
  expect(commandsIn('second')).toBe(send);

  closeSecondComposer();
  expect(commandsIn('first')).toBe(reply);
  expect(commandsIn('second')).toEqual([]);

  registerWidgetCommandMenuItems({
    store,
    surface: firstPane,
    commandMenuItems: send,
  });
  closeFirstComposer();
  expect(commandsIn('first')).toBe(send);
  expect(store.get(sidePanelWidgetFooterCommandMenuItemsState.atom)).toBe(
    reply,
  );
});
