import { findEventActorFromAuthContext } from 'src/engine/core-modules/actor/utils/find-event-actor-from-auth-context.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';

describe('findEventActorFromAuthContext', () => {
  it('returns undefined without an auth context', () => {
    expect(findEventActorFromAuthContext(undefined)).toBeUndefined();
  });

  it('returns undefined for a system auth context, which names no actor', () => {
    expect(
      findEventActorFromAuthContext(
        buildSystemAuthContext('20202020-1c25-4d02-bf25-6aeccf7ea419'),
      ),
    ).toBeUndefined();
  });
});
