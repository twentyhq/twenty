import { getAppEventTriggerInputFields } from '@/workflow/workflow-trigger/utils/getAppEventTriggerInputFields';

describe('getAppEventTriggerInputFields', () => {
  it('should keep the properties whose values come from an options function', () => {
    expect(
      getAppEventTriggerInputFields({
        properties: {
          connectedAccountId: {
            type: 'string',
            label: 'Account',
            optionsLogicFunctionUniversalIdentifier: 'list-accounts',
          },
          chatId: {
            type: 'string',
            optionsLogicFunctionUniversalIdentifier: 'list-chats',
          },
          messageId: { type: 'string', format: 'uuid' },
        },
      }),
    ).toEqual([
      {
        name: 'connectedAccountId',
        label: 'Account',
        optionsLogicFunctionUniversalIdentifier: 'list-accounts',
      },
      {
        name: 'chatId',
        label: 'chatId',
        optionsLogicFunctionUniversalIdentifier: 'list-chats',
      },
    ]);
  });

  it('should return nothing for an event without a schema', () => {
    expect(getAppEventTriggerInputFields(undefined)).toEqual([]);
  });
});
