import { addSharedViewsToHash } from 'src/engine/metadata-modules/minimal-metadata/utils/add-shared-views-to-hash.util';

const buildHash = ({
  sharedViews,
  updatableSharedViews = [],
}: {
  sharedViews: string[];
  updatableSharedViews?: string[];
}) =>
  addSharedViewsToHash({
    hash: 'views',
    sharedViewUniversalIdentifiers: new Set(sharedViews),
    updatableSharedViewUniversalIdentifiers: new Set(updatableSharedViews),
  });

describe('addSharedViewsToHash', () => {
  it('keeps the hash of the views when none is shared', () => {
    expect(buildHash({ sharedViews: [] })).toBe('views');
  });

  it('changes when a view is shared, and when its access level changes', () => {
    const hashes = [
      buildHash({ sharedViews: [] }),
      buildHash({ sharedViews: ['a'] }),
      buildHash({ sharedViews: ['a'], updatableSharedViews: ['a'] }),
      buildHash({ sharedViews: ['a', 'b'], updatableSharedViews: ['a'] }),
    ];

    expect(new Set(hashes).size).toBe(hashes.length);
  });

  it('does not depend on the order of the shares', () => {
    expect(buildHash({ sharedViews: ['a', 'b'] })).toBe(
      buildHash({ sharedViews: ['b', 'a'] }),
    );
  });
});
