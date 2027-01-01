import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';
import { messages } from '~/locales/generated/en';

import {
  LogicFunctionExecutionMode,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { useCoreLogicFunctionsCommands } from '@/object-core/commands/hooks/useCoreLogicFunctionsCommands';
import { type CoreObjectCommandConfig } from '@/object-core/commands/types/CoreObjectCommandConfig';
import { coreLogicFunctionsFilterSettingsState } from '@/object-core/logic-functions/states/coreLogicFunctionsFilterSettingsState';
import { coreLogicFunctionsSelectionState } from '@/object-core/logic-functions/states/coreLogicFunctionsSelectionState';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const CUSTOM_APPLICATION_ID = 'custom-application';
const CUSTOM_FUNCTION_ID = 'custom-function';
const APP_FUNCTION_ID = 'app-function';

const mockHasPermission = jest.fn();
const mockCanRunOnDemand = jest.fn();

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

  const { objectCommands, selectionCommands, ...sectionContexts } = renderHook(
    () => useCoreLogicFunctionsCommands(),
    { wrapper: Wrapper },
  ).result.current;

  return {
    ...sectionContexts,
    objectCommandIds: getAvailableCommandIds(objectCommands),
    selectionCommandIds: getAvailableCommandIds(selectionCommands),
    deleteSelectionLabel: selectionCommands.find(
      ({ id }) => id === CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_DELETE,
    )?.label,
  };
};

describe('useCoreLogicFunctionsCommands', () => {
  beforeEach(() => {
    mockHasPermission.mockReturnValue(true);
    mockCanRunOnDemand.mockReturnValue(true);
  });

  it('offers creation and filters on the functions list', () => {
    const commands = renderCommandsAt({ pathname: '/functions' });

    expect(commands.objectCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_CREATE,
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_FILTERS,
    ]);
    expect(commands.selectionCommandIds).toEqual([]);
  });

  it('offers testing and deletion of the only selected function', () => {
    const commands = renderCommandsAt({
      pathname: '/functions',
      selectedRowIds: [CUSTOM_FUNCTION_ID],
    });

    expect(commands.selectionCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_TEST,
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_DELETE,
    ]);
    expect(commands.deleteSelectionLabel).toBe('Delete Function');
    expect(commands.objectCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_FILTERS,
    ]);
  });

  it('only offers deletion of several selected functions', () => {
    const commands = renderCommandsAt({
      pathname: '/functions',
      selectedRowIds: ['one', 'two'],
    });

    expect(commands.selectionCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTIONS_DELETE,
    ]);
    expect(commands.deleteSelectionLabel).toBe('Delete Functions');
  });

  it('offers testing and deletion on the page of a function the workspace wrote', () => {
    const commands = renderCommandsAt({
      pathname: `/function/${CUSTOM_FUNCTION_ID}`,
    });

    expect(commands.selectionCommandIds).toEqual([
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_TEST,
      CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_DELETE_CURRENT,
    ]);
    expect(commands.selectionSectionContext?.label).toBe('Score lead');
  });

  it('only offers testing of a function an app installed', () => {
    expect(
      renderCommandsAt({ pathname: `/function/${APP_FUNCTION_ID}` })
        .selectionCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_TEST]);
  });

  it('does not offer testing of a function that cannot run on demand', () => {
    mockCanRunOnDemand.mockReturnValue(false);

    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .selectionCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_DELETE_CURRENT]);
  });

  it('only offers testing to a member who can run but not delete functions', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag === PermissionFlagType.LOGIC_FUNCTION_READ ||
        permissionFlag === PermissionFlagType.LOGIC_FUNCTION_RUN,
    );

    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .selectionCommandIds,
    ).toEqual([CORE_OBJECT_COMMAND_IDS.LOGIC_FUNCTION_TEST]);
  });

  it('offers nothing on the pages to a member who cannot read functions', () => {
    mockHasPermission.mockImplementation(
      (permissionFlag: PermissionFlagType) =>
        permissionFlag !== PermissionFlagType.LOGIC_FUNCTION_READ,
    );

    const indexCommands = renderCommandsAt({ pathname: '/functions' });
    const pageCommands = renderCommandsAt({
      pathname: `/function/${CUSTOM_FUNCTION_ID}`,
    });

    expect(indexCommands.objectCommandIds).toEqual([]);
    expect(indexCommands.objectSectionContext).toBeUndefined();
    expect(pageCommands.selectionCommandIds).toEqual([]);
    expect(pageCommands.selectionSectionContext).toBeUndefined();
  });

  it('offers nothing without permissions on functions', () => {
    mockHasPermission.mockReturnValue(false);

    expect(
      renderCommandsAt({
        pathname: '/functions',
        selectedRowIds: [CUSTOM_FUNCTION_ID],
      }).selectionCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: '/functions' }).objectCommandIds,
    ).toEqual([]);
    expect(
      renderCommandsAt({ pathname: `/function/${CUSTOM_FUNCTION_ID}` })
        .selectionCommandIds,
    ).toEqual([]);
  });
});
