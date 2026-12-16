import { isGeneratedConnectedAccountName } from '@/settings/accounts/utils/isGeneratedConnectedAccountName';

describe('isGeneratedConnectedAccountName', () => {
  it.each([
    ['LinkedIn #1', true],
    ['LinkedIn #12', true],
    ['LinkedIn', false],
    ['LinkedIn #', false],
    ['LinkedIn #1a', false],
    ['Team LinkedIn #1', false],
    ['Thomas des Francs', false],
  ])('returns %s → %s', (name, expected) => {
    expect(
      isGeneratedConnectedAccountName({
        name,
        connectionProviderDisplayName: 'LinkedIn',
      }),
    ).toBe(expected);
  });
});
