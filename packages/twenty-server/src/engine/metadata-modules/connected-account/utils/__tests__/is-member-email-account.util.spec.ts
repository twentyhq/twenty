import { ConnectedAccountProvider } from 'twenty-shared/types';

import { isMemberEmailAccount } from 'src/engine/metadata-modules/connected-account/utils/is-member-email-account.util';

describe('isMemberEmailAccount', () => {
  it.each([
    {
      provider: ConnectedAccountProvider.GOOGLE,
      scope: 'USER',
      expected: true,
    },
    {
      provider: ConnectedAccountProvider.MICROSOFT,
      scope: 'USER',
      expected: true,
    },
    {
      provider: ConnectedAccountProvider.EMAIL_GROUP,
      scope: 'WORKSPACE',
      expected: true,
    },
    {
      provider: ConnectedAccountProvider.GOOGLE,
      scope: 'WORKSPACE',
      expected: false,
    },
    {
      provider: ConnectedAccountProvider.IMAP_SMTP_CALDAV,
      scope: 'USER',
      expected: false,
    },
  ] as const)(
    'checks $provider in $scope scope and excludes archived accounts',
    ({ provider, scope, expected }) => {
      expect(isMemberEmailAccount({ provider, scope, archivedAt: null })).toBe(
        expected,
      );
      expect(
        isMemberEmailAccount({ provider, scope, archivedAt: new Date() }),
      ).toBe(false);
    },
  );
});
