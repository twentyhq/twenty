import { getPrivatableFlatEntityMapsKeysToLoad } from 'src/engine/permissions/metadata-permissions/utils/get-privatable-flat-entity-maps-keys-to-load.util';

describe('getPrivatableFlatEntityMapsKeysToLoad', () => {
  it('loads a privatable entity own maps', () => {
    expect(getPrivatableFlatEntityMapsKeysToLoad(['flatViewMaps'])).toEqual([
      'flatViewMaps',
    ]);
  });

  it('loads the maps of the privatable entities a descendant points at', () => {
    expect(getPrivatableFlatEntityMapsKeysToLoad(['flatViewSortMaps'])).toEqual(
      ['flatViewMaps'],
    );
    expect(
      getPrivatableFlatEntityMapsKeysToLoad(['flatPageLayoutWidgetMaps']),
    ).toEqual(['flatViewMaps']);
    expect(
      new Set(
        getPrivatableFlatEntityMapsKeysToLoad(['flatNavigationMenuItemMaps']),
      ),
    ).toEqual(new Set(['flatViewMaps', 'flatWorkflowMaps', 'flatAgentMaps']));
  });

  it('loads nothing for maps unrelated to private metadata', () => {
    expect(
      getPrivatableFlatEntityMapsKeysToLoad([
        'flatFieldMetadataMaps',
        'flatApplicationMaps',
      ]),
    ).toEqual([]);
  });
});
