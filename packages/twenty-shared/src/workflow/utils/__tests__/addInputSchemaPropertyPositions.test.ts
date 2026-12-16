import { addInputSchemaPropertyPositions, type InputSchema } from '@/workflow';

describe('addInputSchemaPropertyPositions', () => {
  it('should stamp declaration order on nested properties', () => {
    const inputSchema: InputSchema = [
      {
        type: 'object',
        properties: {
          from: { type: 'string' },
          body: {
            type: 'object',
            properties: { subject: { type: 'string' } },
          },
        },
      },
    ];

    expect(addInputSchemaPropertyPositions(inputSchema)).toEqual([
      {
        type: 'object',
        properties: {
          from: { type: 'string', position: 0 },
          body: {
            type: 'object',
            position: 1,
            properties: { subject: { type: 'string', position: 0 } },
          },
        },
      },
    ]);
  });

  it('should keep existing positions from a reimported schema', () => {
    const inputSchema: InputSchema = [
      {
        type: 'object',
        properties: {
          note: { type: 'string', position: 2 },
          connectedAccountId: { type: 'string', position: 0 },
        },
      },
    ];

    expect(addInputSchemaPropertyPositions(inputSchema)).toEqual(inputSchema);
  });
});
