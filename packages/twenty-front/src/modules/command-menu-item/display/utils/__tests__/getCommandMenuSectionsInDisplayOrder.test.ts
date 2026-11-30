import { COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER } from '@/command-menu-item/constants/CommandMenuItemSectionsInDisplayOrder';
import { getCommandMenuSectionsInDisplayOrder } from '@/command-menu-item/display/utils/getCommandMenuSectionsInDisplayOrder';

describe('getCommandMenuSectionsInDisplayOrder', () => {
  it('keeps the default order outside settings', () => {
    expect(
      getCommandMenuSectionsInDisplayOrder({ isSettingsPage: false }),
    ).toEqual([...COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER]);
  });

  it('moves Ask AI first on settings pages and keeps the rest in order', () => {
    const sections = getCommandMenuSectionsInDisplayOrder({
      isSettingsPage: true,
    });

    expect(sections[0]).toBe('ASK_AI');
    expect(sections.slice(1)).toEqual(
      COMMAND_MENU_ITEM_SECTIONS_IN_DISPLAY_ORDER.filter(
        (section) => section !== 'ASK_AI',
      ),
    );
  });
});
