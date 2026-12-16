import { getCommandMenuItemSectionsInDisplayOrder } from '@/command-menu-item/utils/getCommandMenuItemSectionsInDisplayOrder';

describe('getCommandMenuItemSectionsInDisplayOrder', () => {
  it('should display settings after go to outside settings', () => {
    const sections = getCommandMenuItemSectionsInDisplayOrder({
      isSettingsPage: false,
    });

    expect(sections.indexOf('SETTINGS')).toBe(sections.indexOf('GO_TO') + 1);
  });

  it('should display settings first on settings pages', () => {
    const sections = getCommandMenuItemSectionsInDisplayOrder({
      isSettingsPage: true,
    });

    expect(sections[0]).toBe('SETTINGS');
    expect(sections).toHaveLength(
      getCommandMenuItemSectionsInDisplayOrder({ isSettingsPage: false })
        .length,
    );
  });
});
