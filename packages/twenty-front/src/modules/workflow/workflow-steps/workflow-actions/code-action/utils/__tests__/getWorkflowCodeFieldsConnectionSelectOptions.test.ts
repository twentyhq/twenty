import { getWorkflowCodeFieldsConnectionSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsConnectionSelectOptions';

const APPLICATION_ID = 'application-id';

const ACCOUNTS = [
  {
    id: 'linkedin-account',
    applicationId: APPLICATION_ID,
    connectionProviderId: 'linkedin-provider',
    name: 'My LinkedIn',
    handle: 'martin@linkedin',
  },
  {
    id: 'unnamed-account',
    applicationId: APPLICATION_ID,
    connectionProviderId: 'other-provider',
    name: null,
    handle: 'unnamed@handle',
  },
  {
    id: 'other-application-account',
    applicationId: 'other-application-id',
    connectionProviderId: 'linkedin-provider',
    name: 'Elsewhere',
    handle: 'elsewhere@handle',
  },
];

const PROVIDERS = [
  {
    id: 'linkedin-provider',
    universalIdentifier: 'linkedin-universal-identifier',
  },
  { id: 'other-provider', universalIdentifier: 'other-universal-identifier' },
];

describe('getWorkflowCodeFieldsConnectionSelectOptions', () => {
  it('labels an unnamed account by its handle', () => {
    expect(
      getWorkflowCodeFieldsConnectionSelectOptions({
        accounts: ACCOUNTS,
        applicationId: APPLICATION_ID,
        connectionProviderUniversalIdentifier: 'other-universal-identifier',
        connectionProviders: PROVIDERS,
        selectedConnectionId: undefined,
        otherMemberConnectionLabel: 'Another member',
      }),
    ).toEqual([{ value: 'unnamed-account', label: 'unnamed@handle' }]);
  });

  it('lists nothing for an input that names no provider', () => {
    expect(
      getWorkflowCodeFieldsConnectionSelectOptions({
        accounts: ACCOUNTS,
        applicationId: APPLICATION_ID,
        connectionProviderUniversalIdentifier: undefined,
        connectionProviders: PROVIDERS,
        selectedConnectionId: undefined,
        otherMemberConnectionLabel: 'Another member',
      }),
    ).toEqual([]);
  });

  it('keeps only the application accounts of the requested provider', () => {
    expect(
      getWorkflowCodeFieldsConnectionSelectOptions({
        accounts: ACCOUNTS,
        applicationId: APPLICATION_ID,
        connectionProviderUniversalIdentifier: 'linkedin-universal-identifier',
        connectionProviders: PROVIDERS,
        selectedConnectionId: 'linkedin-account',
        otherMemberConnectionLabel: 'Another member',
      }),
    ).toEqual([{ value: 'linkedin-account', label: 'My LinkedIn' }]);
  });

  it('shows a selected connection the member cannot list', () => {
    expect(
      getWorkflowCodeFieldsConnectionSelectOptions({
        accounts: ACCOUNTS,
        applicationId: APPLICATION_ID,
        connectionProviderUniversalIdentifier: 'linkedin-universal-identifier',
        connectionProviders: PROVIDERS,
        selectedConnectionId: 'someone-else-account',
        otherMemberConnectionLabel: 'Another member',
      }),
    ).toEqual([
      { value: 'someone-else-account', label: 'Another member' },
      { value: 'linkedin-account', label: 'My LinkedIn' },
    ]);
  });

  it('lists nothing while a named provider is unknown', () => {
    expect(
      getWorkflowCodeFieldsConnectionSelectOptions({
        accounts: ACCOUNTS,
        applicationId: APPLICATION_ID,
        connectionProviderUniversalIdentifier: 'linkedin-universal-identifier',
        connectionProviders: [],
        selectedConnectionId: undefined,
        otherMemberConnectionLabel: 'Another member',
      }),
    ).toEqual([]);
  });
});
