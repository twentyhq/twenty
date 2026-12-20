import { haveHandleAliasesChanged } from 'src/modules/connected-account/email-alias-manager/utils/have-handle-aliases-changed.util';

describe('haveHandleAliasesChanged', () => {
  it('should report a change when aliases were never stored', () => {
    expect(
      haveHandleAliasesChanged({
        previousHandleAliases: null,
        handleAliases: [],
      }),
    ).toBe(true);
  });

  it('should report no change when the same aliases come back in another order', () => {
    expect(
      haveHandleAliasesChanged({
        previousHandleAliases: ['a@acme.com', 'b@acme.com'],
        handleAliases: ['b@acme.com', 'a@acme.com'],
      }),
    ).toBe(false);
  });

  it('should report a change when an alias is added, removed or replaced', () => {
    expect(
      haveHandleAliasesChanged({
        previousHandleAliases: ['a@acme.com'],
        handleAliases: ['a@acme.com', 'b@acme.com'],
      }),
    ).toBe(true);
    expect(
      haveHandleAliasesChanged({
        previousHandleAliases: ['a@acme.com', 'b@acme.com'],
        handleAliases: ['a@acme.com'],
      }),
    ).toBe(true);
    expect(
      haveHandleAliasesChanged({
        previousHandleAliases: ['a@acme.com'],
        handleAliases: ['b@acme.com'],
      }),
    ).toBe(true);
  });
});
