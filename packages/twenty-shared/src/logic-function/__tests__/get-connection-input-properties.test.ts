import { getConnectionInputProperties } from '@/logic-function/get-connection-input-properties';

describe('getConnectionInputProperties', () => {
  it('lists the connection inputs with their provider and value', () => {
    expect(
      getConnectionInputProperties({
        inputSchema: [
          {
            type: 'object',
            properties: {
              sender: {
                type: 'connection',
                connectionProviderName: 'linkedin',
              },
              fallbackSender: { type: 'connection' },
              messageText: { type: 'string' },
            },
          },
        ],
        input: { sender: 'connection-id', messageText: 'Hello' },
      }),
    ).toEqual([
      {
        propertyPath: ['sender'],
        connectionProviderName: 'linkedin',
        value: 'connection-id',
      },
      {
        propertyPath: ['fallbackSender'],
        connectionProviderName: undefined,
        value: undefined,
      },
    ]);
  });

  it('finds connection inputs nested in objects', () => {
    expect(
      getConnectionInputProperties({
        inputSchema: [
          {
            type: 'object',
            properties: {
              options: {
                type: 'object',
                properties: { sender: { type: 'connection' } },
              },
            },
          },
        ],
        input: { options: { sender: 'connection-id' } },
      }),
    ).toEqual([
      {
        propertyPath: ['options', 'sender'],
        connectionProviderName: undefined,
        value: 'connection-id',
      },
    ]);
  });

  it('returns nothing without an object input schema', () => {
    expect(
      getConnectionInputProperties({ inputSchema: undefined, input: {} }),
    ).toEqual([]);
    expect(
      getConnectionInputProperties({
        inputSchema: [{ type: 'string' }],
        input: {},
      }),
    ).toEqual([]);
  });
});
