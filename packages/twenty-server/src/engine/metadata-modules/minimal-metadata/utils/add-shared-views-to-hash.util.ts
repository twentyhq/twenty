import { createHash } from 'crypto';

// Joining a role can give someone a shared view while no view changes, and their browser must load it
export const addSharedViewsToHash = ({
  hash,
  sharedViewUniversalIdentifiers,
  updatableSharedViewUniversalIdentifiers,
}: {
  hash: string;
  sharedViewUniversalIdentifiers: ReadonlySet<string>;
  updatableSharedViewUniversalIdentifiers: ReadonlySet<string>;
}): string =>
  sharedViewUniversalIdentifiers.size === 0
    ? hash
    : createHash('sha256')
        .update(
          JSON.stringify([
            hash,
            [...sharedViewUniversalIdentifiers].sort(),
            [...updatableSharedViewUniversalIdentifiers].sort(),
          ]),
        )
        .digest('hex');
