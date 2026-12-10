import { describe, expect, it } from 'vitest';

import { alloRegisterConnectionFailureHandler } from 'src/logic-functions/handlers/allo-register-connection-failure-handler';
import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';

const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';

describe('alloRegisterConnectionFailureHandler', () => {
  it('should record that Allo could not be set up for the connection', async () => {
    const dependencies = createFakeAlloDependencies();

    await alloRegisterConnectionFailureHandler({
      failure: { payload: { connectedAccountId: CONNECTION_ID } },
      keyValueStore: dependencies.keyValueStore,
    });

    expect(
      dependencies.store.get(
        `allo-webhook-registration-failed:${CONNECTION_ID}`,
      ),
    ).toBe(true);
  });

  it('should do nothing for a payload with an empty connection id', async () => {
    const dependencies = createFakeAlloDependencies();

    await alloRegisterConnectionFailureHandler({
      failure: { payload: { connectedAccountId: '' } },
      keyValueStore: dependencies.keyValueStore,
    });

    expect(dependencies.store.size).toBe(0);
  });
});
