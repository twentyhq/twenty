import { getConnectionInputProperties } from '@/logic-function/get-connection-input-properties';

describe('getConnectionInputProperties', () => {
  it('lists the top-level connection inputs with their provider', () => {
    expect(
      getConnectionInputProperties([
        {
          type: 'object',
          properties: {
            sender: { type: 'connection', connectionProviderName: 'linkedin' },
            fallbackSender: { type: 'connection' },
            messageText: { type: 'string' },
          },
        },
      ]),
    ).toEqual([
      { propertyName: 'sender', connectionProviderName: 'linkedin' },
      { propertyName: 'fallbackSender', connectionProviderName: undefined },
    ]);
  });

  it('returns nothing without an object input schema', () => {
    expect(getConnectionInputProperties(undefined)).toEqual([]);
    expect(getConnectionInputProperties([{ type: 'string' }])).toEqual([]);
  });
});
