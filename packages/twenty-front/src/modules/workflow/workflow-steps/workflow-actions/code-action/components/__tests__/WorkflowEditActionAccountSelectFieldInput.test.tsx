import { WorkflowEditActionCodeFields } from '@/workflow/workflow-steps/workflow-actions/code-action/components/WorkflowEditActionCodeFields';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type ReactNode } from 'react';

const mockAccount = {
  id: 'my-account',
  name: 'Ada LinkedIn',
  handle: 'ada-linkedin',
  applicationId: 'linkedin-app',
  connectionProviderId: 'linkedin-provider',
  archivedAt: null,
};
let mockAccounts = [mockAccount];
let mockLoading = false;

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({ objectMetadataItems: [] }),
}));

jest.mock(
  '@/settings/app-preferences/hooks/useMyPersonalConnectedAccounts',
  () => ({
    useMyPersonalConnectedAccounts: () => ({
      accounts: mockAccounts,
      loading: mockLoading,
      error: undefined,
    }),
  }),
);

jest.mock(
  '~/pages/settings/applications/hooks/useFindApplicationConnectionProviders',
  () => ({
    useFindApplicationConnectionProviders: () => ({
      connectionProviders: [{ id: 'linkedin-provider', name: 'linkedin' }],
      loading: false,
    }),
  }),
);

const renderField = (value?: string) => {
  const onChange = jest.fn();
  const store = createStore();
  render(
    <WorkflowEditActionCodeFields
      functionInput={{ connectedAccountId: value }}
      inputSchema={[
        {
          type: 'object',
          properties: {
            connectedAccountId: {
              type: 'string',
              label: 'Send from',
              optionsSource: {
                type: 'myConnectedAccounts',
                connectionProviderName: 'linkedin',
              },
            },
          },
        },
      ]}
      applicationId="linkedin-app"
      onInputChange={onChange}
    />,
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <I18nProvider i18n={i18n}>
          <Provider store={store}>{children}</Provider>
        </I18nProvider>
      ),
    },
  );
  return onChange;
};

beforeEach(() => {
  mockLoading = false;
  mockAccounts = [mockAccount];
});

it('lists named accounts and saves the selected account ID', async () => {
  mockAccounts.push(
    { ...mockAccount, id: 'second-account', name: 'Ada work LinkedIn' },
    {
      ...mockAccount,
      id: 'other-provider',
      name: 'My WhatsApp',
      connectionProviderId: 'whatsapp-provider',
    },
    {
      ...mockAccount,
      id: 'other-app',
      name: 'Another application',
      applicationId: 'other-app',
    },
  );
  const user = userEvent.setup();
  const onChange = renderField();

  await user.click(screen.getByText('Select an account'));
  expect(await screen.findByText('Ada LinkedIn')).toBeVisible();
  expect(screen.queryByText('My WhatsApp')).not.toBeInTheDocument();
  expect(screen.queryByText('Another application')).not.toBeInTheDocument();
  await user.click(screen.getByText('Ada work LinkedIn'));

  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange).toHaveBeenLastCalledWith('second-account', [
    'connectedAccountId',
  ]);
  expect(screen.getByText('Ada work LinkedIn')).toBeVisible();
});

it('keeps a saved account another member cannot select', async () => {
  const user = userEvent.setup();
  const onChange = renderField('previous-member-account');

  expect(screen.getByText('Previously selected account')).toBeVisible();
  expect(onChange).not.toHaveBeenCalled();
  await user.click(screen.getByText('Previously selected account'));
  const dropdown = within(await screen.findByRole('dialog'));
  await user.click(dropdown.getByText('Previously selected account'));
  expect(onChange).not.toHaveBeenCalled();
  await user.click(screen.getByText('Ada LinkedIn'));
  expect(onChange).toHaveBeenCalledWith('my-account', ['connectedAccountId']);
});

it('shows how to connect an account when no matching account is available', () => {
  mockAccounts = [];
  const onChange = renderField();

  expect(
    screen.getByText('Connect an account in your app preferences.'),
  ).toBeVisible();
  expect(onChange).not.toHaveBeenCalled();
});

it('keeps the input disabled while its accounts are loading', () => {
  mockLoading = true;
  const onChange = renderField();

  expect(screen.getByText('Loading accounts…')).toBeVisible();
  expect(
    screen.queryByText('Connect an account in your app preferences.'),
  ).not.toBeInTheDocument();
  expect(onChange).not.toHaveBeenCalled();
});
