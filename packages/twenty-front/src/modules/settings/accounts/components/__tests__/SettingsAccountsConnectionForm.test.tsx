import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { useForm } from 'react-hook-form';
import { type AccountType } from 'twenty-shared/constants';

import { SettingsAccountsConnectionForm } from '@/settings/accounts/components/SettingsAccountsConnectionForm';
import { PASSWORD_MANAGER_IGNORE_ATTRIBUTES } from '@/ui/input/constants/PasswordManagerIgnoreAttributes';
import { type ConnectionFormData } from '@/settings/accounts/types/ConnectionFormData';
import { type ConnectionFormValues } from '@/settings/accounts/types/ConnectionFormValues';

type ConnectionFormWrapperProps = {
  existingProtocols?: AccountType[];
};

const ConnectionFormWrapper = ({
  existingProtocols,
}: ConnectionFormWrapperProps) => {
  const { control } = useForm<
    ConnectionFormValues,
    unknown,
    ConnectionFormData
  >({
    defaultValues: {
      IMAP: { host: '', port: 993 },
      SMTP: { host: '', port: 587 },
    },
  });

  return (
    <SettingsAccountsConnectionForm
      control={control}
      isEditing={existingProtocols !== undefined}
      existingProtocols={existingProtocols}
    />
  );
};

const renderConnectionForm = (existingProtocols?: AccountType[]) =>
  render(
    <Provider store={createStore()}>
      <I18nProvider i18n={i18n}>
        <ConnectionFormWrapper existingProtocols={existingProtocols} />
      </I18nProvider>
    </Provider>,
  );

it('opts every password out of saved-login autofill when creating an account', () => {
  renderConnectionForm();

  for (const protocol of ['IMAP', 'SMTP', 'CalDAV']) {
    expect(screen.getByLabelText(`${protocol} Password`)).toHaveAttribute(
      'autocomplete',
      'new-password',
    );
  }
});

const expectPasswordManagersIgnored = (input: HTMLElement) => {
  for (const [attribute, value] of Object.entries(
    PASSWORD_MANAGER_IGNORE_ATTRIBUTES,
  )) {
    expect(input).toHaveAttribute(attribute, String(value));
  }
};

it('opts every credential field out of third-party password managers', () => {
  renderConnectionForm();

  for (const label of [
    'IMAP Username (Optional)',
    'IMAP Password',
    'SMTP Username',
    'SMTP Password',
    'CalDAV Username',
    'CalDAV Password',
  ]) {
    expectPasswordManagersIgnored(screen.getByLabelText(label));
  }
});

it('lets a custom port replace the default once every digit is deleted', async () => {
  renderConnectionForm();

  for (const [label, defaultPort] of [
    ['IMAP Port', 993],
    ['SMTP Port', 587],
  ] as const) {
    const portInput = screen.getByLabelText(label);

    expect(portInput).toHaveValue(defaultPort);

    await userEvent.clear(portInput);

    expect(portInput).toHaveValue(null);
    expect(portInput).toHaveAttribute('placeholder', String(defaultPort));

    await userEvent.type(portInput, '465');

    expect(portInput).toHaveValue(465);
  }
});

it('keeps saved-login autofill out of an unlocked password when editing an account', async () => {
  renderConnectionForm(['IMAP']);

  await userEvent.click(
    screen.getByRole('button', { name: 'Change password' }),
  );

  const imapPassword = screen.getByLabelText('IMAP Password');

  expect(imapPassword).toBeEnabled();
  expect(imapPassword).toHaveAttribute('type', 'password');
  expect(imapPassword).toHaveAttribute('autocomplete', 'new-password');
  expectPasswordManagersIgnored(imapPassword);
});
