import { getConnectionInputProperties } from '@/logic-function/get-connection-input-properties';

describe('getConnectionInputProperties', () => {
  it('lists the connection inputs with their provider', () => {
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
      }),
    ).toEqual([
      {
        propertyPath: ['sender'],
        connectionProviderName: 'linkedin',
      },
      {
        propertyPath: ['fallbackSender'],
        connectionProviderName: undefined,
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
      }),
    ).toEqual([
      {
        propertyPath: ['options', 'sender'],
        connectionProviderName: undefined,
      },
    ]);
  });

  it('returns nothing without an object input schema', () => {
    expect(getConnectionInputProperties({ inputSchema: undefined })).toEqual(
      [],
    );
    expect(
      getConnectionInputProperties({
        inputSchema: [{ type: 'string' }],
      }),
    ).toEqual([]);
  });
});
