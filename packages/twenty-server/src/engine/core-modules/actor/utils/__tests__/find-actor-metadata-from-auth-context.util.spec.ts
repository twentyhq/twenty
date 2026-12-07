import { findActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/find-actor-metadata-from-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

describe('findActorMetadataFromAuthContext', () => {
  it('returns undefined without an auth context', () => {
    expect(findActorMetadataFromAuthContext(undefined)).toBeUndefined();
  });

  it('returns undefined for a system auth context, which names no actor', () => {
    expect(
      findActorMetadataFromAuthContext(
        buildSystemAuthContext('20202020-1c25-4d02-bf25-6aeccf7ea419'),
      ),
    ).toBeUndefined();
  });
});
