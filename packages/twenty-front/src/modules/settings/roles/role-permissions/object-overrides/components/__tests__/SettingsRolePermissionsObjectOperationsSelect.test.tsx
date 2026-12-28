import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'jotai';
import { type ReactNode, useState } from 'react';

import { SettingsRolePermissionsObjectOperationsSelect } from '@/settings/roles/role-permissions/object-overrides/components/SettingsRolePermissionsObjectOperationsSelect';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider i18n={i18n}>
    <Provider>{children}</Provider>
  </I18nProvider>
);

const onChangeSpy = jest.fn();

const OperationsPicker = () => {
  const [operations, setOperations] = useState<
    SettingsRoleObjectPermissionKey[]
  >([]);

  return (
    <SettingsRolePermissionsObjectOperationsSelect
      dropdownId="required-operations-test"
      selectedOperations={operations}
      onChange={(nextOperations) => {
        onChangeSpy(nextOperations);
        setOperations(nextOperations);
      }}
      requiredOperations={['canReadAllRecords']}
      requiredOperationReason="Requested by Lead enricher"
    />
  );
};

describe('SettingsRolePermissionsObjectOperationsSelect with required operations', () => {
  it('keeps a required action checked and locked while other actions change', async () => {
    const user = userEvent.setup();

    render(<OperationsPicker />, { wrapper: Wrapper });

    await user.click(screen.getByText('See'));

    const seeOption = screen.getByRole('option', { name: /See/ });

    expect(seeOption).toHaveAttribute('aria-selected', 'true');
    expect(seeOption).toBeDisabled();
    expect(screen.getByText('Requested by Lead enricher')).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: /Edit/ }));

    expect(onChangeSpy).toHaveBeenLastCalledWith([
      'canReadAllRecords',
      'canUpdateAllRecords',
    ]);
  });
});
