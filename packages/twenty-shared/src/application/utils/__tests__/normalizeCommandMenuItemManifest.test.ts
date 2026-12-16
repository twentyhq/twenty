import { type CommandMenuItemManifest } from '@/application/frontComponentManifestType';
import { normalizeCommandMenuItemManifest } from '@/application/utils/normalizeCommandMenuItemManifest';

const BASE_MANIFEST: CommandMenuItemManifest = {
  universalIdentifier: 'item',
  label: 'Run',
  frontComponentUniversalIdentifier: 'front-component',
};

describe('normalizeCommandMenuItemManifest', () => {
  it('should keep availabilityNativePageKey', () => {
    expect(
      normalizeCommandMenuItemManifest({
        ...BASE_MANIFEST,
        availabilityNativePageKey: 'agents',
      }),
    ).toEqual({ ...BASE_MANIFEST, availabilityNativePageKey: 'agents' });
  });

  it('should move the deprecated workflow core object to the workflows native page', () => {
    expect(
      normalizeCommandMenuItemManifest({
        ...BASE_MANIFEST,
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual({ ...BASE_MANIFEST, availabilityNativePageKey: 'workflows' });
  });

  it('should prefer availabilityNativePageKey when both are set', () => {
    expect(
      normalizeCommandMenuItemManifest({
        ...BASE_MANIFEST,
        availabilityNativePageKey: 'agents',
        availabilityCoreObjectName: 'workflow',
      }),
    ).toEqual({ ...BASE_MANIFEST, availabilityNativePageKey: 'agents' });
  });

  it('should leave an item without a native page unchanged', () => {
    expect(normalizeCommandMenuItemManifest(BASE_MANIFEST)).toEqual(
      BASE_MANIFEST,
    );
  });
});
