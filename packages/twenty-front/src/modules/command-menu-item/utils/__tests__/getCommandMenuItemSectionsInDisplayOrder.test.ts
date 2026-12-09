import { getCommandMenuItemSectionsInDisplayOrder } from '@/command-menu-item/utils/getCommandMenuItemSectionsInDisplayOrder';

describe('getCommandMenuItemSectionsInDisplayOrder', () => {
  it('should display settings after go to outside settings', () => {
    const sections = getCommandMenuItemSectionsInDisplayOrder({
      isSettingsPage: false,
    });

    expect(sections.indexOf('SETTINGS')).toBe(sections.indexOf('GO_TO') + 1);
  });

  it('should display settings before go to on settings pages', () => {
    const sections = getCommandMenuItemSectionsInDisplayOrder({
      isSettingsPage: true,
    });

    expect(sections.indexOf('SETTINGS')).toBe(sections.indexOf('GO_TO') - 1);
    expect(sections).toHaveLength(
      getCommandMenuItemSectionsInDisplayOrder({ isSettingsPage: false })
        .length,
    );
  });
});
