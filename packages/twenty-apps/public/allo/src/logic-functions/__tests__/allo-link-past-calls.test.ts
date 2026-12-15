import { describe, expect, it } from 'vitest';

import alloLinkPastCallsOnPersonCreated from 'src/logic-functions/allo-link-past-calls-on-person-created';
import alloLinkPastCallsOnPersonUpdated from 'src/logic-functions/allo-link-past-calls-on-person-updated';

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
});
