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
                connectionProviderUniversalIdentifier: 'linkedin',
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
        connectionProviderUniversalIdentifier: 'linkedin',
        value: 'connection-id',
      },
      {
        propertyPath: ['fallbackSender'],
        connectionProviderUniversalIdentifier: undefined,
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
        connectionProviderUniversalIdentifier: undefined,
        value: 'connection-id',
      },
    ]);
  });

  it('reports a variable on an enclosing object as the connection value', () => {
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
        input: { options: '{{trigger.options}}' },
      }),
    ).toEqual([
      {
        propertyPath: ['options', 'sender'],
        connectionProviderUniversalIdentifier: undefined,
        value: '{{trigger.options}}',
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
