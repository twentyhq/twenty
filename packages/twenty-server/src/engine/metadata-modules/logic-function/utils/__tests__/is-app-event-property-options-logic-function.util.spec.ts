import { isAppEventPropertyOptionsLogicFunction } from 'src/engine/metadata-modules/logic-function/utils/is-app-event-property-options-logic-function.util';

const MESSAGE_RECEIVED_EVENT = {
  schema: {
    type: 'object' as const,
    properties: {
      connectedAccountId: {
        type: 'string' as const,
        optionsLogicFunctionUniversalIdentifier: 'list-accounts',
      },
      messageId: { type: 'string' as const },
    },
  },
};

describe('isAppEventPropertyOptionsLogicFunction', () => {
  it('should be true when an event property references the function', () => {
    expect(
      isAppEventPropertyOptionsLogicFunction({
        flatLogicFunction: { universalIdentifier: 'list-accounts' },
        applicationFlatEventMetadatas: [MESSAGE_RECEIVED_EVENT],
      }),
    ).toBe(true);
  });

  it('should be false when no event property references the function', () => {
    expect(
      isAppEventPropertyOptionsLogicFunction({
        flatLogicFunction: { universalIdentifier: 'read-secrets' },
        applicationFlatEventMetadatas: [
          MESSAGE_RECEIVED_EVENT,
          { schema: { type: 'object' as const } },
        ],
      }),
    ).toBe(false);
  });
});
