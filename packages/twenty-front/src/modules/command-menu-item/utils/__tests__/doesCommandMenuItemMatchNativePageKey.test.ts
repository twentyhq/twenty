import { doesCommandMenuItemMatchNativePageKey } from '@/command-menu-item/utils/doesCommandMenuItemMatchNativePageKey';

describe('doesCommandMenuItemMatchNativePageKey', () => {
  it('shows workflow commands only on the workflows native page', () => {
    const activateWorkflow = { availabilityNativePageKey: 'workflows' };

    expect(
      doesCommandMenuItemMatchNativePageKey('workflows')(activateWorkflow),
    ).toBe(true);
    expect(
      doesCommandMenuItemMatchNativePageKey('agents')(activateWorkflow),
    ).toBe(false);
    expect(doesCommandMenuItemMatchNativePageKey(null)(activateWorkflow)).toBe(
      false,
    );
  });

  it('shows commands without a native page everywhere', () => {
    const companyCommand = { availabilityNativePageKey: null };

    expect(
      doesCommandMenuItemMatchNativePageKey('workflows')(companyCommand),
    ).toBe(true);
    expect(
      doesCommandMenuItemMatchNativePageKey('agents')(companyCommand),
    ).toBe(true);
    expect(doesCommandMenuItemMatchNativePageKey(null)(companyCommand)).toBe(
      true,
    );
  });
});
