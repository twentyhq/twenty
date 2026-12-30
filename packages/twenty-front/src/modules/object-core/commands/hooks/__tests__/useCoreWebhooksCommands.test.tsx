import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhookDeleteCurrentCommandId';
import { CORE_WEBHOOKS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksCreateCommandId';
import { CORE_WEBHOOKS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksDeleteCommandId';
import { CORE_WEBHOOKS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreWebhooksFiltersCommandId';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { coreWebhooksFilterSettingsState } from '@/object-core/webhooks/states/coreWebhooksFilterSettingsState';
import { coreWebhooksSelectionState } from '@/object-core/webhooks/states/coreWebhooksSelectionState';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockHasPermission = jest.fn();

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: (permissionFlag: PermissionFlagType) =>
    mockHasPermission(permissionFlag),
}));

const renderCommandsAt = ({
  pathname,
  selectedRowIds = [],
}: {
  pathname: string;
  selectedRowIds?: string[];
}) => {
  const store = createStore();

  store.set(coreWebhooksSelectionState.atom, {
    filterSettings: store.get(coreWebhooksFilterSettingsState.atom),
    rowIds: selectedRowIds,
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      </I18nProvider>
    </JotaiProvider>
  );

  return renderHook(() => useCoreWebhooksCommands(), { wrapper: Wrapper })
    .result.current;
};

describe('useCoreWebhooksCommands', () => {
  beforeEach(() => {
    mockHasPermission.mockReturnValue(true);
  });

  it('offers creation and filters on the webhooks list', () => {
    const commands = renderCommandsAt({ pathname: '/outgoing-webhooks' });

    expect(commands.coreWebhooksIndexCommandIds).toEqual([
      CORE_WEBHOOKS_CREATE_COMMAND_ID,
      CORE_WEBHOOKS_FILTERS_COMMAND_ID,
    ]);
    expect(commands.coreWebhooksSelectionCommandIds).toEqual([]);
  });

  it('offers deletion of the selected webhooks', () => {
    const commands = renderCommandsAt({
      pathname: '/outgoing-webhooks',
      selectedRowIds: ['one', 'two'],
    });

    expect(commands.coreWebhooksSelectionCommandIds).toEqual([
      CORE_WEBHOOKS_DELETE_COMMAND_ID,
    ]);
    expect(commands.deleteSelectionCommandLabel).toBe('Delete Webhooks');
  });

  it('offers deletion of the open webhook', () => {
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .coreWebhooksSelectionCommandIds,
    ).toEqual([CORE_WEBHOOK_DELETE_CURRENT_COMMAND_ID]);
  });

  it('does not offer creation to a member who cannot assign roles', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag !== PermissionFlagType.ROLES,
    );

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' })
        .coreWebhooksIndexCommandIds,
    ).toEqual([CORE_WEBHOOKS_FILTERS_COMMAND_ID]);
  });

  it('only offers filters to a member who can only see webhooks', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag === PermissionFlagType.WEBHOOK_READ,
    );

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' })
        .coreWebhooksIndexCommandIds,
    ).toEqual([CORE_WEBHOOKS_FILTERS_COMMAND_ID]);
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .coreWebhooksSelectionCommandIds,
    ).toEqual([]);
  });

  it('offers nothing without the permission on webhooks', () => {
    mockHasPermission.mockReturnValue(false);

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' })
        .coreWebhooksIndexCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .coreWebhooksSelectionCommandIds,
    ).toEqual([]);
  });
});
