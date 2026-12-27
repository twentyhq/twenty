import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { type RolePermissionGrants } from 'twenty-shared/application';

import { AiPermissionsPanel } from '@/ai/permissions/components/AiPermissionsPanel';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

jest.mock('@/mcp-servers/hooks/useFindManyMcpServers', () => ({
  useFindManyMcpServers: () => ({ mcpServers: [] }),
}));

jest.mock(
  '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags',
  () => ({ useSettingsPermissionFlags: () => [] }),
);

const onChange = jest.fn();

const StatefulPanel = ({
  initialGrants,
  isReadOnly,
}: {
  initialGrants: RolePermissionGrants;
  isReadOnly: boolean;
}) => {
  const [grants, setGrants] = useState(initialGrants);

  return (
    <AiPermissionsPanel
      grants={grants}
      onChange={(nextGrants) => {
        setGrants(nextGrants);
        onChange(nextGrants);
      }}
      isReadOnly={isReadOnly}
    />
  );
};

const renderPanel = ({
  initialGrants = {},
  isReadOnly = false,
}: {
  initialGrants?: RolePermissionGrants;
  isReadOnly?: boolean;
} = {}) => {
  const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
  });

  return render(
    <MetadataWrapper>
      <I18nProvider i18n={i18n}>
        <MemoryRouter>
          <StatefulPanel
            initialGrants={initialGrants}
            isReadOnly={isReadOnly}
          />
        </MemoryRouter>
      </I18nProvider>
    </MetadataWrapper>,
  );
};

const searchPeople = () =>
  userEvent.type(screen.getByPlaceholderText('Search permissions'), 'People');

describe('AiPermissionsPanel', () => {
  beforeAll(() => {
    // jsdom has no PointerEvent, which the switch dispatches on click
    window.PointerEvent ??= MouseEvent as typeof PointerEvent;
  });

  beforeEach(() => {
    onChange.mockClear();
  });

  it('grants access to all records on grants that hold none', async () => {
    renderPanel();

    await userEvent.click(screen.getAllByRole('switch', { name: 'See' })[0]);

    expect(onChange).toHaveBeenLastCalledWith({
      recordsPermissions: {
        canReadAllRecords: true,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
      },
    });
  });

  it('shows an object as following all records until it is changed', async () => {
    renderPanel({
      initialGrants: { recordsPermissions: { canReadAllRecords: true } },
    });

    await searchPeople();

    expect(screen.getByRole('switch', { name: 'See' })).toBeChecked();

    await userEvent.click(screen.getByRole('switch', { name: 'See' }));

    expect(onChange).toHaveBeenLastCalledWith({
      recordsPermissions: {
        canReadAllRecords: true,
        objects: [
          {
            objectUniversalIdentifier: expect.any(String),
            canReadAllRecords: false,
            canUpdateAllRecords: false,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
          },
        ],
      },
    });
    expect(screen.getByRole('switch', { name: 'See' })).not.toBeChecked();
  });

  it('changes nothing when read-only', async () => {
    renderPanel({ isReadOnly: true });

    await userEvent.click(screen.getAllByRole('switch', { name: 'See' })[0]);

    expect(onChange).not.toHaveBeenCalled();
  });
});
