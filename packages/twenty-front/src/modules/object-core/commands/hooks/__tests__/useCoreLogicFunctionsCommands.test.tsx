import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { messages } from '~/locales/generated/en';

import {
  LogicFunctionExecutionMode,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionDeleteCurrentCommandId';
import { CORE_LOGIC_FUNCTION_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionTestCommandId';
import { CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsCreateCommandId';
import { CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsDeleteCommandId';
import { CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID } from '@/object-core/commands/constants/CoreLogicFunctionsFiltersCommandId';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { useCoreLogicFunctionsSelectionCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsSelectionCommands';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const CUSTOM_APPLICATION_ID = 'custom-application';
const CUSTOM_FUNCTION_ID = 'custom-function';
const APP_FUNCTION_ID = 'app-function';

const mockHasPermission = jest.fn();
const mockCanRunOnDemand = jest.fn();
const mockIsFunctionsPageEnabled = jest.fn();

jest.mock('@/logic-functions/hooks/useGetOneLogicFunction', () => ({
  useGetOneLogicFunction: ({ skip }: { skip?: boolean }) => ({
    logicFunction:
      skip === true ? null : { canRunOnDemand: mockCanRunOnDemand() },
    loading: false,
  }),
}));

jest.mock('@/settings/roles/hooks/useHasPermissionFlag', () => ({
  useHasPermissionFlag: (permissionFlag: PermissionFlagType) =>
    mockHasPermission(permissionFlag),
}));

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => mockIsFunctionsPageEnabled(),
}));

jest.mock('@/object-metadata/hooks/useGetIsMetadataItemCustom', () => ({
  useGetIsMetadataItemCustom:
    () =>
    ({ applicationId }: { applicationId?: string | null }) =>
      applicationId === 'custom-application',
}));

const buildLogicFunction = (
  logicFunction: Pick<LogicFunction, 'id' | 'name' | 'applicationId'>,
): LogicFunction => ({
  __typename: 'LogicFunction',
  description: null,
  runtime: 'nodejs22.x',
  timeoutSeconds: 300,
  executionMode: LogicFunctionExecutionMode.LIVE,
  sourceHandlerPath: 'src/index.ts',
  handlerName: 'main',
  triggerTypes: [],
  serverRouteTriggerSettings: null,
  toolTriggerSettings: null,
  workflowActionTriggerSettings: null,
  universalIdentifier: logicFunction.id,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  ...logicFunction,
});

const renderCommandsAt = ({
  pathname,
  selectedRowIds = [],
}: {
  pathname: string;
  selectedRowIds?: string[];
}) => {
  const store = createStore();

  store.set(metadataStoreState.atomFamily('logicFunctions'), {
    current: [
      buildLogicFunction({
        id: CUSTOM_FUNCTION_ID,
        name: 'Score lead',
        applicationId: CUSTOM_APPLICATION_ID,
      }),
      buildLogicFunction({
        id: APP_FUNCTION_ID,
        name: 'Sync',
        applicationId: 'installed-app',
      }),
    ],
    draft: [],
    status: 'up-to-date',
  });

  store.set(coreLogicFunctionsSelectionState.atom, {
    filterSettings: store.get(coreLogicFunctionsFilterSettingsState.atom),
    rowIds: selectedRowIds,
  });

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <JotaiProvider store={store}>
      <I18nProvider i18n={i18n}>
        <MemoryRouter initialEntries={[pathname]}>{children}</MemoryRouter>
      </I18nProvider>
    </JotaiProvider>
  );

  return renderHook(
    () => ({
      ...useCoreLogicFunctionsCommands(),
      ...useCoreLogicFunctionsSelectionCommands(),
    }),
    { wrapper: Wrapper },
  ).result.current;
};

describe('useCoreLogicFunctionsCommands', () => {
  beforeEach(() => {
    mockHasPermission.mockReturnValue(true);
    mockCanRunOnDemand.mockReturnValue(true);
    mockIsFunctionsPageEnabled.mockReturnValue(true);
  });

  it('offers creation and filters on the functions list', () => {
    const commands = renderCommandsAt({ pathname: '/functions' });

    expect(commands.coreLogicFunctionsIndexCommandIds).toEqual([
      CORE_LOGIC_FUNCTIONS_CREATE_COMMAND_ID,
      CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID,
    ]);
    expect(commands.coreLogicFunctionsSelectionCommandIds).toEqual([]);
    expect(commands.coreLogicFunctionPageCommandIds).toEqual([]);
  });

  it('offers testing and deletion of the only selected function', () => {
    const commands = renderCommandsAt({
      pathname: '/functions',
      selectedRowIds: [CUSTOM_FUNCTION_ID],
    });

    expect(commands.coreLogicFunctionsSelectionCommandIds).toEqual([
      CORE_LOGIC_FUNCTION_TEST_COMMAND_ID,
      CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID,
    ]);
    expect(commands.deleteCommandLabel).toBe('Delete Function');
    expect(commands.coreLogicFunctionsIndexCommandIds).toEqual([
      CORE_LOGIC_FUNCTIONS_FILTERS_COMMAND_ID,
    ]);
  });

  it('only offers deletion of several selected functions', () => {
    const commands = renderCommandsAt({
      pathname: '/functions',
      selectedRowIds: ['one', 'two'],
    });

    expect(commands.coreLogicFunctionsSelectionCommandIds).toEqual([
      CORE_LOGIC_FUNCTIONS_DELETE_COMMAND_ID,
    ]);
    expect(commands.deleteCommandLabel).toBe('Delete Functions');
  });

  it('offers testing and deletion on the page of a function the workspace wrote', () => {
    const commands = renderCommandsAt({
      pathname: `/function/${CUSTOM_FUNCTION_ID}`,
    });

    expect(commands.coreLogicFunctionPageCommandIds).toEqual([
      CORE_LOGIC_FUNCTION_TEST_COMMAND_ID,
      CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID,
    ]);
    expect(commands.coreLogicFunctionSelectionSectionContext?.label).toBe(
      'Score lead',
    );
  });

  it('only offers testing of a function an app installed', () => {
    expect(
      renderCommandsAt({ pathname: `/function/${APP_FUNCTION_ID}` })
        .coreLogicFunctionPageCommandIds,
    ).toEqual([CORE_LOGIC_FUNCTION_TEST_COMMAND_ID]);
  });

  it('does not offer testing of a function that cannot run on demand', () => {
    mockCanRunOnDemand.mockReturnValue(false);

    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .coreLogicFunctionPageCommandIds,
    ).toEqual([CORE_LOGIC_FUNCTION_DELETE_CURRENT_COMMAND_ID]);
  });

  it('only offers testing to a member who can run but not delete functions', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag === PermissionFlagType.LOGIC_FUNCTION_READ ||
        permissionFlag === PermissionFlagType.LOGIC_FUNCTION_RUN,
    );

    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .coreLogicFunctionPageCommandIds,
    ).toEqual([CORE_LOGIC_FUNCTION_TEST_COMMAND_ID]);
  });

  it.each([
    { isFunctionsPageEnabled: false, canRead: true },
    { isFunctionsPageEnabled: true, canRead: false },
  ])(
    'offers nothing when the page is unavailable (flag: $isFunctionsPageEnabled, read: $canRead)',
    ({ isFunctionsPageEnabled, canRead }) => {
      mockIsFunctionsPageEnabled.mockReturnValue(isFunctionsPageEnabled);
      mockHasPermission.mockImplementation(
        (permissionFlag: PermissionFlagType) =>
          permissionFlag !== PermissionFlagType.LOGIC_FUNCTION_READ || canRead,
      );

      const indexCommands = renderCommandsAt({ pathname: '/functions' });
      const pageCommands = renderCommandsAt({
        pathname: `/function/${CUSTOM_FUNCTION_ID}`,
      });

      expect(indexCommands.coreLogicFunctionsIndexCommandIds).toEqual([]);
      expect(
        indexCommands.coreLogicFunctionsObjectSectionContext,
      ).toBeUndefined();
      expect(pageCommands.coreLogicFunctionPageCommandIds).toEqual([]);
      expect(
        pageCommands.coreLogicFunctionSelectionSectionContext,
      ).toBeUndefined();
    },
  );

  it('offers nothing without permissions on functions', () => {
    mockHasPermission.mockReturnValue(false);

    expect(
      renderCommandsAt({
        pathname: '/functions',
        selectedRowIds: [CUSTOM_FUNCTION_ID],
      }).coreLogicFunctionsSelectionCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: '/functions' })
        .coreLogicFunctionsIndexCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .coreLogicFunctionPageCommandIds,
    ).toEqual([]);
  });
});
