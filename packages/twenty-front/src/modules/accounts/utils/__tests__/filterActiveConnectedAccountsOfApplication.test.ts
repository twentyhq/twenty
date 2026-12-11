import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';

const CONNECTED_ACCOUNTS = [
  { id: 'mine', applicationId: 'linkedin', archivedAt: null },
  { id: 'archived', applicationId: 'linkedin', archivedAt: '2026-01-01' },
  { id: 'other-app', applicationId: 'gmail', archivedAt: null },
];

describe('filterActiveConnectedAccountsOfApplication', () => {
  it('should keep the active accounts of the application', () => {
    expect(
      filterActiveConnectedAccountsOfApplication({
        connectedAccounts: CONNECTED_ACCOUNTS,
        applicationId: 'linkedin',
      }).map(({ id }) => id),
    ).toEqual(['mine']);
  });

  it('should keep nothing without an application', () => {
    expect(
      filterActiveConnectedAccountsOfApplication({
        connectedAccounts: CONNECTED_ACCOUNTS,
        applicationId: undefined,
      }),
    ).toEqual([]);
  });
});
