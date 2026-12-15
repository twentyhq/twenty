import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, describe, expect, it, vi } from 'vitest';

import alloLinkPastCallsOnPersonCreated from 'src/logic-functions/allo-link-past-calls-on-person-created';
import alloLinkPastCallsOnPersonUpdated from 'src/logic-functions/allo-link-past-calls-on-person-updated';
import { alloLinkPastCallsHandler } from 'src/logic-functions/handlers/allo-link-past-calls-handler';

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = () => Promise.reject(new Error('Too Many Requests'));
    mutation = () => Promise.reject(new Error('Too Many Requests'));
  },
}));

describe('allo-link-past-calls triggers', () => {
  it('should run on every new person', () => {
    expect(
      alloLinkPastCallsOnPersonCreated.config.databaseEventTriggerSettings,
    ).toEqual({ eventName: 'person.created', batchMode: true });
  });

  it("should run only when a person's phones change", () => {
    expect(
      alloLinkPastCallsOnPersonUpdated.config.databaseEventTriggerSettings,
    ).toEqual({
      eventName: 'person.updated',
      updatedFields: ['phones'],
      batchMode: true,
    });
  });

  describe('handler', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('should ask for a retry when Twenty fails, so the person event is not dropped', async () => {
      vi.stubEnv('APPLICATION_ID', 'application-1');

      await expect(
        alloLinkPastCallsHandler({
          events: [
            {
              properties: {
                after: {
                  id: 'person-marie',
                  phones: { primaryPhoneNumber: '+33612345678' },
                },
              },
            },
          ],
        }),
      ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
    });
  });
});
