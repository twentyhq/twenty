import { addSharedViewsToHash } from 'src/engine/metadata-modules/minimal-metadata/utils/add-shared-views-to-hash.util';

const buildHash = (sharedViews: string[], updatableSharedViews: string[]) =>
  addSharedViewsToHash({
    hash: 'views',
    sharedViewUniversalIdentifiers: new Set(sharedViews),
    updatableSharedViewUniversalIdentifiers: new Set(updatableSharedViews),
  });

describe('addSharedViewsToHash', () => {
  it('keeps the hash of the views when none is shared', () => {
    expect(buildHash([], [])).toBe('views');
  });

  it('changes when a view is shared, and when its access level changes', () => {
    const hashes = [
      buildHash([], []),
      buildHash(['a'], []),
      buildHash(['a'], ['a']),
      buildHash(['a', 'b'], ['a']),
    ];

    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it('does not depend on the order of the shares', () => {
    expect(buildHash(['a', 'b'], [])).toBe(buildHash(['b', 'a'], []));
  });
});
