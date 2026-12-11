import { resolveCommandMenuItemAvailabilityNativePageKeyAlias } from 'src/engine/metadata-modules/command-menu-item/utils/resolve-command-menu-item-availability-native-page-key-alias.util';

describe('resolveCommandMenuItemAvailabilityNativePageKeyAlias', () => {
  it('should keep availabilityNativePageKey when the alias is not sent', () => {
    expect(
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        label: 'Run',
        availabilityNativePageKey: 'agents',
      }),
    ).toEqual({ label: 'Run', availabilityNativePageKey: 'agents' });
  });

  it('should map the deprecated workflow core object to the workflows native page', () => {
    expect(
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        label: 'Run',
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual({ label: 'Run', availabilityNativePageKey: 'workflows' });
  });

  it('should keep a null alias as a cleared native page', () => {
    expect(
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        availabilityCoreObjectName: null,
      }),
    ).toEqual({ availabilityNativePageKey: null });
  });

  it('should reject an unknown alias instead of dropping the scope', () => {
    expect(() =>
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        availabilityCoreObjectName: 'agent',
      }),
    ).toThrow('Unknown availabilityCoreObjectName agent');
  });

  it('should accept both fields when they match', () => {
    expect(
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        availabilityNativePageKey: 'workflows',
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual({ availabilityNativePageKey: 'workflows' });
  });

  it('should reject both fields when they differ', () => {
    expect(() =>
      resolveCommandMenuItemAvailabilityNativePageKeyAlias({
        availabilityNativePageKey: 'agents',
        availabilityCoreObjectName: 'workflow',
      }),
    ).toThrow(
      'availabilityNativePageKey and availabilityCoreObjectName must match',
    );
  });
});
