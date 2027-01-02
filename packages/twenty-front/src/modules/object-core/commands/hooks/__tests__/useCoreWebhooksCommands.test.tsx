import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';

import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { useCoreWebhooksCommands } from '@/object-core/commands/hooks/useCoreWebhooksCommands';
import { type CoreObjectCommandConfig } from '@/object-core/commands/types/CoreObjectCommandConfig';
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

const getAvailableCommandIds = (commands: CoreObjectCommandConfig[]) =>
  commands.filter(({ isAvailable }) => isAvailable).map(({ id }) => id);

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
    <MockedProvider mocks={[]}>
      <JotaiProvider store={store}>
        <ToastProvider>
          <I18nProvider i18n={i18n}>
            <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
          </I18nProvider>
        </ToastProvider>
      </JotaiProvider>
    </MockedProvider>
  );

  const { objectCommands, selectionCommands } = renderHook(
    () => useCoreWebhooksCommands(),
    { wrapper: Wrapper },
  ).result.current;

  return {
    objectCommandIds: getAvailableCommandIds(objectCommands),
    selectionCommandIds: getAvailableCommandIds(selectionCommands),
    deleteSelectionLabel: selectionCommands.find(
      ({ id }) => id === CORE_OBJECT_COMMAND_IDS.WEBHOOKS_DELETE,
    )?.label,
  };
};

describe('useCoreWebhooksCommands', () => {
  beforeEach(() => {
    mockHasPermission.mockReturnValue(true);
  });

  it('offers creation and filters on the webhooks list', () => {
    const commands = renderCommandsAt({ pathname: '/outgoing-webhooks' });

    expect(commands.objectCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.WEBHOOKS_CREATE,
      CORE_OBJECT_COMMAND_IDS.WEBHOOKS_FILTERS,
    ]);
    expect(commands.selectionCommandIds).toEqual([]);
  });

  it('offers deletion of the selected webhooks', () => {
    const commands = renderCommandsAt({
      pathname: '/outgoing-webhooks',
      selectedRowIds: ['one', 'two'],
    });

    expect(commands.selectionCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.WEBHOOKS_DELETE,
    ]);
    expect(commands.deleteSelectionLabel).toBe('Delete Webhooks');
  });

  it('offers deletion of the open webhook', () => {
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .selectionCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.WEBHOOK_DELETE_CURRENT]);
  });

  it('does not offer creation to a member who cannot assign roles', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag !== PermissionFlagType.ROLES,
    );

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' }).objectCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.WEBHOOKS_FILTERS]);
  });

  it('only offers filters to a member who can only see webhooks', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag === PermissionFlagType.WEBHOOK_READ,
    );

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' }).objectCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.WEBHOOKS_FILTERS]);
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .selectionCommandIds,
    ).toEqual([]);
  });

  it('offers nothing without the permission on webhooks', () => {
    mockHasPermission.mockReturnValue(false);

    expect(
      renderCommandsAt({ pathname: '/outgoing-webhooks' }).objectCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: '/outgoing-webhook/one' })
        .selectionCommandIds,
    ).toEqual([]);
  });
});
