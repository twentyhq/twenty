import { getWorkflowAccountSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowAccountSelectOptions';

const ACCOUNT = {
  id: 'my-linkedin',
  name: 'My LinkedIn',
  handle: 'linkedin-handle',
  applicationId: 'linkedin-app',
  connectionProviderId: 'linkedin-provider',
  archivedAt: null,
};

const OPTIONS = {
  accounts: [ACCOUNT],
  applicationId: 'linkedin-app',
  connectionProviderName: 'linkedin',
  connectionProviders: [{ id: 'linkedin-provider', name: 'linkedin' }],
};

describe('getWorkflowAccountSelectOptions', () => {
  it('shows names while saving connection IDs', () => {
    expect(getWorkflowAccountSelectOptions(OPTIONS)).toEqual([
      { value: 'my-linkedin', label: 'My LinkedIn' },
    ]);
  });

  it('excludes other applications, providers and archived connections', () => {
    expect(
      getWorkflowAccountSelectOptions({
        ...OPTIONS,
        accounts: [
          ACCOUNT,
          { ...ACCOUNT, id: 'other-app', applicationId: 'another-app' },
          {
            ...ACCOUNT,
            id: 'other-provider',
            connectionProviderId: 'another-provider',
          },
          { ...ACCOUNT, id: 'archived', archivedAt: '2026-01-01' },
        ],
      }),
    ).toEqual([{ value: 'my-linkedin', label: 'My LinkedIn' }]);
  });

  it('uses the handle when a connection has no name', () => {
    expect(
      getWorkflowAccountSelectOptions({
        ...OPTIONS,
        accounts: [{ ...ACCOUNT, name: null }],
      }),
    ).toEqual([{ value: 'my-linkedin', label: 'linkedin-handle' }]);
  });

  it.each([
    { applicationId: undefined },
    { connectionProviderName: undefined },
    { connectionProviders: [] },
  ])(
    'does not expose accounts before the app and provider resolve (%j)',
    (missing) => {
      expect(
        getWorkflowAccountSelectOptions({ ...OPTIONS, ...missing }),
      ).toEqual([]);
    },
  );
});
