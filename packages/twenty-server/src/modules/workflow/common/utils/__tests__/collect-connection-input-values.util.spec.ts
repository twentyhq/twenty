import { collectConnectionInputValues } from 'src/modules/workflow/common/utils/collect-connection-input-values.util';

describe('collectConnectionInputValues', () => {
  it('collects connection values at any depth and ignores other strings', () => {
    expect(
      collectConnectionInputValues({
        input: {
          account: 'account-1',
          text: 'hello',
          nested: { account: 'account-2' },
          list: [{ account: 'account-3' }],
        },
        properties: {
          account: { type: 'string', format: 'connection' },
          text: { type: 'string' },
          nested: {
            type: 'object',
            properties: { account: { type: 'string', format: 'connection' } },
          },
          list: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                account: { type: 'string', format: 'connection' },
              },
            },
          },
        },
      }),
    ).toEqual(['account-1', 'account-2', 'account-3']);
  });

  it('collects nothing without a schema', () => {
    expect(
      collectConnectionInputValues({
        input: { account: 'account-1' },
        properties: undefined,
      }),
    ).toEqual([]);
  });
});
