import { applyFrontComponentMcpAppToolEvent } from '@/mcp-app/utils/applyFrontComponentMcpAppToolEvent';

describe('applyFrontComponentMcpAppToolEvent', () => {
  it('streams partial arguments, then settles on the final ones', () => {
    const streaming = applyFrontComponentMcpAppToolEvent(
      { status: 'input-streaming' },
      { type: 'input-partial', arguments: { name: 'Ac' } },
    );

    expect(streaming).toEqual({
      status: 'input-streaming',
      input: { name: 'Ac' },
    });
    expect(
      applyFrontComponentMcpAppToolEvent(streaming, {
        type: 'input',
        arguments: { name: 'Acme' },
      }),
    ).toEqual({ status: 'input-available', input: { name: 'Acme' } });
  });

  it('exposes the structured content of a successful result as the output', () => {
    expect(
      applyFrontComponentMcpAppToolEvent(
        { status: 'input-available', input: { id: '1' } },
        {
          type: 'result',
          result: {
            content: [{ type: 'text', text: '{"id":"1"}' }],
            structuredContent: { id: '1' },
          },
        },
      ),
    ).toEqual({
      status: 'output-available',
      input: { id: '1' },
      output: { id: '1' },
    });
  });

  it('reports a failed result with its text content', () => {
    expect(
      applyFrontComponentMcpAppToolEvent(
        { status: 'input-available' },
        {
          type: 'result',
          result: {
            content: [{ type: 'text', text: 'Record not found' }],
            isError: true,
          },
        },
      ),
    ).toEqual({ status: 'output-error', errorText: 'Record not found' });
  });

  it('reports a cancelled call as an error', () => {
    expect(
      applyFrontComponentMcpAppToolEvent(
        { status: 'input-available' },
        { type: 'cancelled', reason: 'User stopped the response' },
      ),
    ).toEqual({
      status: 'output-error',
      errorText: 'User stopped the response',
    });
  });
});
