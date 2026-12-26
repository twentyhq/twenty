import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { type AppLocale } from 'twenty-shared/translations';
import { AppPath, OpenRecordIn, SidePanelPages } from 'twenty-shared/types';

import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { useFrontComponentExecutionContext } from '@/front-components/hooks/useFrontComponentExecutionContext';
import { type useNavigateApp } from '~/hooks/useNavigateApp';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';
import { getTestEnrichedObjectMetadataItemsMock } from '~/testing/utils/getTestEnrichedObjectMetadataItemsMock';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

jest.mock('@/object-metadata/hooks/useObjectMetadataItems', () => ({
  useObjectMetadataItems: () => ({
    objectMetadataItems: [
      { nameSingular: 'workflow', openRecordIn: 'RECORD_PAGE', fields: [] },
      {
        nameSingular: 'lead',
        openRecordIn: 'USER_CHOICE',
        fields: [
          {
            id: 'files-field-id',
            universalIdentifier: 'files-field-universal-identifier',
            type: 'FILES',
          },
          {
            id: 'text-field-id',
            universalIdentifier: 'text-field-universal-identifier',
            type: 'TEXT',
          },
        ],
      },
    ],
  }),
}));

const CURRENT_PAGE_INSTANCE_ID = 'current-page-instance-id';
const DESTINATION_PAGE_ID = 'destination-page-id';

const mockNavigateApp = jest.fn<
  void,
  Parameters<ReturnType<typeof useNavigateApp>>
>((_to, _params, _queryParams, options) =>
  options?.onDestinationPageInitialization?.(DESTINATION_PAGE_ID),
);
const mockRequestApplicationAccessTokenRefresh = jest.fn();
const mockOpenConfirmationModal = jest.fn();
const mockNavigateSidePanel = jest.fn();
const mockOpenRecordInSidePanel = jest.fn();
const mockOpenRoutedPageInSidePanel = jest.fn(() => 'routed-page-id');
const mockOpenRichTextInSidePanel = jest.fn();
const mockOpenComposeEmailInSidePanel = jest.fn();
const mockOpenFrontComponentInSidePanel = jest.fn();
const mockSetSidePanelSearch = jest.fn();
const mockGetIcon = jest.fn((name: string) => `icon-${name}`);
const mockUnmountEngineCommand = jest.fn();

const mockCloseSidePanelMenu = jest.fn();
const mockSetCommandMenuItemProgress = jest.fn();
const mockCopyToClipboardWithoutSuccessToast = jest.fn();
const mockDirectUploadFile = jest.fn();
const mockSetRecordPageActiveTabId = jest.fn();
const mockStorageSet = jest.fn();
const mockStorageDelete = jest.fn();
const mockStorageClear = jest.fn();

let mockCurrentUser: { id: string } | null = { id: 'user-123' };
let mockIsMobile = false;

let mockLocationSearch = '';
let mockLocationPathname = '/';
let mockLocationHash = '';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useLocation: () => ({
    search: mockLocationSearch,
    pathname: mockLocationPathname,
    hash: mockLocationHash,
  }),
}));

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => mockNavigateApp,
}));

jest.mock(
  '@/front-components/hooks/useFrontComponentApplicationTokenPair',
  () => ({
    useFrontComponentApplicationTokenPair: () => ({
      requestApplicationAccessTokenRefresh:
        mockRequestApplicationAccessTokenRefresh,
    }),
  }),
);

jest.mock(
  '@/command-menu-item/confirmation-modal/hooks/useCommandMenuConfirmationModal',
  () => ({
    useCommandMenuConfirmationModal: () => ({
      openConfirmationModal: mockOpenConfirmationModal,
    }),
  }),
);

const mockOpenAskAiPageWithPreprompt = jest.fn();

jest.mock('@/ai-chat/composer/hooks/useOpenAskAiPageWithPreprompt', () => ({
  useOpenAskAiPageWithPreprompt: () => ({
    openAskAiPageWithPreprompt: mockOpenAskAiPageWithPreprompt,
  }),
}));

const mockStartFrontComponentAiChat = jest.fn();

jest.mock('@/front-components/hooks/useStartFrontComponentAiChat', () => ({
  useStartFrontComponentAiChat: () => ({
    startFrontComponentAiChat: mockStartFrontComponentAiChat,
  }),
}));

jest.mock('@/side-panel/hooks/useNavigateSidePanel', () => ({
  useNavigateSidePanel: () => ({
    navigateSidePanel: mockNavigateSidePanel,
  }),
}));

jest.mock('@/side-panel/hooks/useOpenRecordInSidePanel', () => ({
  useOpenRecordInSidePanel: () => ({
    openRecordInSidePanel: mockOpenRecordInSidePanel,
  }),
}));

jest.mock('@/side-panel/routing/hooks/useOpenRoutedPageInSidePanel', () => ({
  useOpenRoutedPageInSidePanel: () => ({
    openRoutedPageInSidePanel: mockOpenRoutedPageInSidePanel,
  }),
}));

jest.mock('@/side-panel/hooks/useOpenRichTextInSidePanel', () => ({
  useOpenRichTextInSidePanel: () => ({
    openRichTextInSidePanel: mockOpenRichTextInSidePanel,
  }),
}));

jest.mock('@/side-panel/hooks/useOpenComposeEmailInSidePanel', () => ({
  useOpenComposeEmailInSidePanel: () => ({
    openComposeEmailInSidePanel: mockOpenComposeEmailInSidePanel,
  }),
}));

jest.mock('@/side-panel/hooks/useOpenFrontComponentInSidePanel', () => ({
  useOpenFrontComponentInSidePanel: () => ({
    openFrontComponentInSidePanel: mockOpenFrontComponentInSidePanel,
  }),
}));

jest.mock(
  '@/command-menu-item/engine-command/hooks/useUnmountEngineCommand',
  () => ({
    useUnmountCommand: () => mockUnmountEngineCommand,
  }),
);

const mockEnqueueToast = jest.fn();

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

jest.mock('@/side-panel/hooks/useSidePanelMenu', () => ({
  useSidePanelMenu: () => ({
    closeSidePanelMenu: mockCloseSidePanelMenu,
  }),
}));

jest.mock('twenty-ui/icon/provider', () => ({
  useIcons: () => ({
    getIcon: mockGetIcon,
  }),
}));

jest.mock('twenty-ui/utilities', () => ({
  useIsMobile: () => mockIsMobile,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => mockCurrentUser,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useSetAtomState', () => ({
  useSetAtomState: () => mockSetSidePanelSearch,
}));

jest.mock('@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState', () => ({
  useSetAtomFamilyState: () => mockSetCommandMenuItemProgress,
}));

jest.mock('~/hooks/useCopyToClipboard', () => ({
  useCopyToClipboard: () => ({
    copyToClipboardWithoutSuccessToast: mockCopyToClipboardWithoutSuccessToast,
  }),
}));

jest.mock('@/file/hooks/useDirectFileUpload', () => ({
  useDirectFileUpload: () => ({
    uploadFile: mockDirectUploadFile,
  }),
}));

jest.mock(
  'twenty-front-component-renderer',
  () => ({
    buildFrontComponentStorageNamespace: ({
      applicationId,
      userId,
    }: {
      applicationId: string;
      userId: string;
    }) => `frontComponentStorage:${applicationId}:${userId}:`,
    setFrontComponentStorageItem: (...args: unknown[]) =>
      mockStorageSet(...args),
    deleteFrontComponentStorageItem: (...args: unknown[]) =>
      mockStorageDelete(...args),
    clearFrontComponentStorage: (...args: unknown[]) =>
      mockStorageClear(...args),
  }),
  { virtual: true },
);

jest.mock('@/page-layout/utils/setRecordPageActiveTabId', () => ({
  setRecordPageActiveTabId: (params: unknown) =>
    mockSetRecordPageActiveTabId(params),
}));

const renderUseFrontComponentExecutionContext = (
  params: Omit<
    Parameters<typeof useFrontComponentExecutionContext>[0],
    'colorScheme' | 'applicationId'
  > & { colorScheme?: 'light' | 'dark'; applicationId?: string },
) =>
  renderHook(
    (parameters) =>
      useFrontComponentExecutionContext({
        colorScheme: 'light',
        applicationId: APPLICATION_ID,
        ...parameters,
      }),
    {
      initialProps: params,
      wrapper: ({ children }) => (
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: CURRENT_PAGE_INSTANCE_ID }}
        >
          <I18nProvider i18n={i18n}>{children}</I18nProvider>
        </ContextStoreComponentInstanceContext.Provider>
      ),
    },
  );

const FRONT_COMPONENT_ID = 'fc-test-id';
const APPLICATION_ID = 'application-test-id';
const STORAGE_NAMESPACE = `frontComponentStorage:${APPLICATION_ID}:user-123:`;
const COMMAND_MENU_ITEM_ID = 'cmd-item-1';

const setOpenRecordInPreference = (openRecordIn: OpenRecordIn) =>
  getDefaultStore().set(currentWorkspaceMemberState.atom, {
    ...mockedWorkspaceMemberData,
    openRecordIn,
  });

describe('useFrontComponentExecutionContext', () => {
  beforeAll(() => {
    setTestObjectMetadataItemsInMetadataStore(
      getDefaultStore(),
      getTestEnrichedObjectMetadataItemsMock(),
    );
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUser = { id: 'user-123' };
    mockIsMobile = false;
    mockLocationSearch = '';
    mockLocationPathname = '/';
    mockLocationHash = '';
    getDefaultStore().set(currentWorkspaceMemberState.atom, null);
  });

  describe('executionContext', () => {
    it('should return frontComponentId, userId, recordId, and selectedRecordIds with single record', () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        selectedRecordIds: ['record-456'],
      });

      expect(result.current.executionContext).toEqual({
        frontComponentId: FRONT_COMPONENT_ID,
        userId: 'user-123',
        recordId: 'record-456',
        selectedRecordIds: ['record-456'],
        selectedRecordsFilter: null,
        selectedObjectMetadata: null,
        timelineActivityId: null,
        colorScheme: 'light',
        locale: i18n.locale as AppLocale,
        location: {
          pathname: '/',
          search: '',
          hash: '',
          origin: window.location.origin,
        },
      });
    });

    it('should pass the selected records filter through', () => {
      const selectedRecordsFilter = {
        and: [
          { name: { ilike: '%acme%' } },
          { not: { id: { in: ['record-3'] } } },
        ],
      };

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        selectedRecordIds: [],
        selectedRecordsFilter,
      });

      expect(result.current.executionContext.selectedRecordsFilter).toEqual(
        selectedRecordsFilter,
      );
    });

    it('should return null recordId when multiple selectedRecordIds provided', () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        selectedRecordIds: ['record-1', 'record-2', 'record-3'],
      });

      expect(result.current.executionContext).toEqual({
        frontComponentId: FRONT_COMPONENT_ID,
        userId: 'user-123',
        recordId: null,
        selectedRecordIds: ['record-1', 'record-2', 'record-3'],
        selectedRecordsFilter: null,
        selectedObjectMetadata: null,
        timelineActivityId: null,
        colorScheme: 'light',
        locale: i18n.locale as AppLocale,
        location: {
          pathname: '/',
          search: '',
          hash: '',
          origin: window.location.origin,
        },
      });
    });

    it('should expose the URL pathname, query string, hash and the app origin', () => {
      mockLocationSearch = '?project=abc&tab=2';
      mockLocationPathname = '/page/page-record-id';
      mockLocationHash = '#details';

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      expect(result.current.executionContext.location).toEqual({
        pathname: '/page/page-record-id',
        search: '?project=abc&tab=2',
        hash: '#details',
        origin: window.location.origin,
      });
    });

    it('should update the location when the host route changes', () => {
      const { result, rerender } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      mockLocationPathname = '/page/page-record-id';
      mockLocationSearch = '?project=abc';
      rerender();

      expect(result.current.executionContext.location).toEqual({
        pathname: '/page/page-record-id',
        search: '?project=abc',
        hash: '',
        origin: window.location.origin,
      });
    });

    it('should update the location when only the hash changes', () => {
      const { result, rerender } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      mockLocationHash = '#details';
      rerender();

      expect(result.current.executionContext.location).toEqual({
        pathname: '/',
        search: '',
        hash: '#details',
        origin: window.location.origin,
      });
    });

    it('should return null userId when no current user', () => {
      mockCurrentUser = null;

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      expect(result.current.executionContext.userId).toBeNull();
    });

    it('should return null recordId and empty selectedRecordIds when no selectedRecordIds provided', () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      expect(result.current.executionContext.recordId).toBeNull();
      expect(result.current.executionContext.selectedRecordIds).toEqual([]);
    });

    it('should return null recordId and empty selectedRecordIds when empty array provided', () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        selectedRecordIds: [],
      });

      expect(result.current.executionContext.recordId).toBeNull();
      expect(result.current.executionContext.selectedRecordIds).toEqual([]);
    });

    it('should expose the provided colorScheme', () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        colorScheme: 'dark',
      });

      expect(result.current.executionContext.colorScheme).toBe('dark');
    });

    it.each([
      { objectNameSingular: 'company', selectedRecordIds: ['record-1'] },
      {
        objectNameSingular: 'person',
        selectedRecordIds: ['record-1', 'record-2'],
      },
      { objectNameSingular: 'person', selectedRecordIds: [] },
    ])(
      'should expose only object identity for $objectNameSingular with $selectedRecordIds',
      ({ objectNameSingular, selectedRecordIds }) => {
        const objectMetadataItem =
          getMockObjectMetadataItemOrThrow(objectNameSingular);

        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
          objectNameSingular,
          selectedRecordIds,
        });

        expect(result.current.executionContext.selectedObjectMetadata).toEqual({
          id: objectMetadataItem.id,
          nameSingular: objectMetadataItem.nameSingular,
          namePlural: objectMetadataItem.namePlural,
        });
        expect(result.current.executionContext.selectedRecordIds).toEqual(
          selectedRecordIds,
        );
      },
    );

    it('should update object metadata and clear it when context is absent or unresolved', () => {
      const { result, rerender } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        objectNameSingular: 'company',
        selectedRecordIds: ['record-1'],
      });

      expect(result.current.executionContext.selectedObjectMetadata?.id).toBe(
        getMockObjectMetadataItemOrThrow('company').id,
      );

      rerender({
        frontComponentId: FRONT_COMPONENT_ID,
        objectNameSingular: 'person',
        selectedRecordIds: ['record-2'],
      });

      expect(result.current.executionContext.selectedObjectMetadata).toEqual({
        id: getMockObjectMetadataItemOrThrow('person').id,
        nameSingular: 'person',
        namePlural: 'people',
      });

      rerender({
        frontComponentId: FRONT_COMPONENT_ID,
        objectNameSingular: 'unknown',
      });

      expect(result.current.executionContext.selectedObjectMetadata).toBeNull();

      rerender({ frontComponentId: FRONT_COMPONENT_ID });

      expect(result.current.executionContext.selectedObjectMetadata).toBeNull();
    });
  });

  describe('navigate', () => {
    it('should call navigateApp with the provided arguments', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.navigate(
          '/settings' as never,
          { id: '1' } as never,
          { tab: 'general' } as never,
          { replace: true } as never,
        );
      });

      expect(mockNavigateApp).toHaveBeenCalledWith(
        '/settings',
        { id: '1' },
        { tab: 'general' },
        { replace: true },
      );
    });

    it.each([
      { destinationObjectNameSingular: 'company', isParentViewCarried: true },
      { destinationObjectNameSingular: 'person', isParentViewCarried: false },
    ])(
      'should carry the parent view to a $destinationObjectNameSingular record: $isParentViewCarried',
      async ({ destinationObjectNameSingular, isParentViewCarried }) => {
        const store = getDefaultStore();
        const parentView = {
          parentViewComponentId: 'parent-view-component-id',
          parentViewObjectNameSingular: 'company',
          parentViewFilterGroups: [],
          parentViewFilters: [],
          parentViewSorts: [],
        };
        const destinationParentViewState =
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId: DESTINATION_PAGE_ID,
          });

        store.set(destinationParentViewState, undefined);
        store.set(
          contextStoreRecordShowParentViewComponentState.atomFamily({
            instanceId: CURRENT_PAGE_INSTANCE_ID,
          }),
          parentView,
        );

        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
        });

        await act(async () => {
          await result.current.frontComponentHostCommunicationApi.navigate(
            AppPath.RecordShowPage,
            {
              objectNameSingular: destinationObjectNameSingular,
              objectRecordId: 'record-2',
            },
          );
        });

        expect(store.get(destinationParentViewState)).toEqual(
          isParentViewCarried ? parentView : undefined,
        );
      },
    );
  });

  describe('openSidePanelPage', () => {
    it('should call navigateSidePanel with resolved icon', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: '/side-panel-page' as never,
            pageTitle: 'My Page',
            pageIcon: 'IconSettings',
            shouldResetSearchState: false,
          },
        );
      });

      expect(mockNavigateSidePanel).toHaveBeenCalledWith({
        page: '/side-panel-page',
        pageTitle: 'My Page',
        pageIcon: 'icon-IconSettings',
      });

      expect(mockSetSidePanelSearch).not.toHaveBeenCalled();
    });

    it('should reset side panel search state when shouldResetSearchState is true', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: '/page' as never,
            pageTitle: 'Title',
            pageIcon: 'IconSearch',
            shouldResetSearchState: true,
          },
        );
      });

      expect(mockSetSidePanelSearch).toHaveBeenCalledWith('');
    });
  });

  describe('openSidePanelPage with a routed page', () => {
    it('should open a canonical app path in the secondary surface', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            to: AppPath.RecordIndexPage,
            params: { objectNamePlural: 'companies' },
            queryParams: { viewId: 'view-id' },
            hash: 'table',
            pageTitle: 'Companies',
            resetNavigationStack: true,
          },
        );
      });

      expect(mockOpenRoutedPageInSidePanel).toHaveBeenCalledWith({
        path: '/objects/companies?viewId=view-id#table',
        pageTitle: 'Companies',
        resetNavigationStack: true,
      });
    });

    it('should reject a path the secondary route tree cannot render', async () => {
      mockOpenRoutedPageInSidePanel.mockReturnValueOnce(null as never);

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await expect(
        result.current.frontComponentHostCommunicationApi.openSidePanelPage({
          to: AppPath.Home,
        } as never),
      ).rejects.toThrow('Unsupported side-panel route: /home');
    });

    it('lets the workspace route registry decide whether a settings route can render', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            to: AppPath.SettingsCatchAll,
            params: { '*': 'objects/companies/name' },
          },
        );
      });

      expect(mockOpenRoutedPageInSidePanel).toHaveBeenCalledWith({
        path: '/settings/objects/companies/name',
        pageTitle: undefined,
        resetNavigationStack: undefined,
      });
    });

    it('rejects legacy ViewRecords because it has no canonical route params', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await expect(
        result.current.frontComponentHostCommunicationApi.openSidePanelPage({
          page: SidePanelPages.ViewRecords,
          pageTitle: 'Legacy records',
        } as never),
      ).rejects.toThrow(
        'ViewRecords is no longer supported. Open AppPath.RecordIndexPage with typed params instead.',
      );

      expect(mockNavigateSidePanel).not.toHaveBeenCalled();
    });

    it('rejects page layout pages because they need the layout they edit', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await expect(
        result.current.frontComponentHostCommunicationApi.openSidePanelPage({
          page: SidePanelPages.DashboardChartSettings,
          pageTitle: 'Chart',
          pageIcon: 'IconChartPie',
        }),
      ).rejects.toThrow(
        'dashboard-chart-settings edits the page layout it was opened from and cannot be opened by a front component',
      );

      expect(mockNavigateSidePanel).not.toHaveBeenCalled();
    });

    it('maps legacy Copilot calls to AskAI', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.Copilot,
            pageTitle: 'Legacy AI',
            pageIcon: 'IconSparkles',
            shouldResetSearchState: true,
          } as never,
        );
      });

      expect(mockNavigateSidePanel).toHaveBeenCalledWith({
        page: SidePanelPages.AskAI,
        pageTitle: 'Legacy AI',
        pageIcon: 'icon-IconSparkles',
      });
      expect(mockSetSidePanelSearch).toHaveBeenCalledWith('');
    });

    it('starts the AskAI chat through the application when the preprompt is sent', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.AskAI,
            pageTitle: 'Ask AI',
            preprompt: {
              text: 'Summarize this company',
              mode: 'SEND',
              model: 'FAST',
            },
          },
        );
      });

      expect(mockStartFrontComponentAiChat).toHaveBeenCalledWith({
        applicationId: APPLICATION_ID,
        text: 'Summarize this company',
        model: 'FAST',
      });
      expect(mockOpenAskAiPageWithPreprompt).not.toHaveBeenCalled();
      expect(mockNavigateSidePanel).not.toHaveBeenCalled();
    });

    it('stages the AskAI preprompt as a draft when it is not sent', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.AskAI,
            pageTitle: 'Ask AI',
            preprompt: { text: 'Summarize this company', mode: 'PREFILL' },
          },
        );
      });

      expect(mockStartFrontComponentAiChat).not.toHaveBeenCalled();
      expect(mockOpenAskAiPageWithPreprompt).toHaveBeenCalledWith(
        expect.objectContaining({ mode: 'PREFILL' }),
      );
    });
  });

  describe('openSidePanelPage with a record context', () => {
    it('should open the record in the side panel when the object is supported', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewRecord,
            recordId: 'lead-1',
            objectNameSingular: 'lead',
            resetNavigationStack: true,
          },
        );
      });

      expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith({
        recordId: 'lead-1',
        objectNameSingular: 'lead',
        resetNavigationStack: true,
      });
      expect(mockNavigateApp).not.toHaveBeenCalled();
      expect(mockNavigateSidePanel).not.toHaveBeenCalled();
    });

    it('should forward the tab to the side panel record page', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewRecord,
            recordId: 'lead-1',
            objectNameSingular: 'lead',
            tab: 'tab-emails',
          },
        );
      });

      expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith({
        recordId: 'lead-1',
        objectNameSingular: 'lead',
        tab: 'tab-emails',
        resetNavigationStack: undefined,
      });
    });

    it('should set the record page active tab when falling back to full-page navigation', async () => {
      mockIsMobile = true;

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewRecord,
            recordId: 'lead-1',
            objectNameSingular: 'lead',
            tab: 'tab-emails',
          },
        );
      });

      expect(mockSetRecordPageActiveTabId).toHaveBeenCalledWith({
        recordId: 'lead-1',
        objectNameSingular: 'lead',
        tabId: 'tab-emails',
        store: expect.anything(),
      });
      expect(mockNavigateApp).toHaveBeenCalledWith(
        AppPath.RecordShowPage,
        { objectNameSingular: 'lead', objectRecordId: 'lead-1' },
        undefined,
        undefined,
      );
      expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
    });

    it('should fall back to full-page navigation on mobile', async () => {
      mockIsMobile = true;

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewRecord,
            recordId: 'lead-1',
            objectNameSingular: 'lead',
          },
        );
      });

      expect(mockNavigateApp).toHaveBeenCalledWith(
        AppPath.RecordShowPage,
        { objectNameSingular: 'lead', objectRecordId: 'lead-1' },
        undefined,
        undefined,
      );
      expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
    });

    it('should fall back to full-page navigation when the object is pinned to the record page', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewRecord,
            recordId: 'workflow-1',
            objectNameSingular: 'workflow',
          },
        );
      });

      expect(mockNavigateApp).toHaveBeenCalledWith(
        AppPath.RecordShowPage,
        { objectNameSingular: 'workflow', objectRecordId: 'workflow-1' },
        undefined,
        undefined,
      );
      expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
    });
    describe('with the user open record preference', () => {
      const openLeadRecord = async () => {
        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
        });

        await act(async () => {
          await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
            {
              page: SidePanelPages.ViewRecord,
              recordId: 'lead-1',
              objectNameSingular: 'lead',
            },
          );
        });
      };

      it('should navigate to the record page when the user prefers the record page', async () => {
        setOpenRecordInPreference(OpenRecordIn.RECORD_PAGE);

        await openLeadRecord();

        expect(mockNavigateApp).toHaveBeenCalledTimes(1);
        expect(mockNavigateApp).toHaveBeenCalledWith(
          AppPath.RecordShowPage,
          { objectNameSingular: 'lead', objectRecordId: 'lead-1' },
          undefined,
          undefined,
        );
        expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
      });

      it('should open the side panel when the user prefers the side panel', async () => {
        setOpenRecordInPreference(OpenRecordIn.SIDE_PANEL);

        await openLeadRecord();

        expect(mockOpenRecordInSidePanel).toHaveBeenCalledTimes(1);
        expect(mockOpenRecordInSidePanel).toHaveBeenCalledWith({
          recordId: 'lead-1',
          objectNameSingular: 'lead',
          resetNavigationStack: undefined,
        });
        expect(mockNavigateApp).not.toHaveBeenCalled();
      });

      it('should navigate to the record page on mobile even when the user prefers the side panel', async () => {
        setOpenRecordInPreference(OpenRecordIn.SIDE_PANEL);
        mockIsMobile = true;

        await openLeadRecord();

        expect(mockNavigateApp).toHaveBeenCalledTimes(1);
        expect(mockNavigateApp).toHaveBeenCalledWith(
          AppPath.RecordShowPage,
          { objectNameSingular: 'lead', objectRecordId: 'lead-1' },
          undefined,
          undefined,
        );
        expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
      });

      it('should keep the object-level record page setting when the user prefers the side panel', async () => {
        setOpenRecordInPreference(OpenRecordIn.SIDE_PANEL);

        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
        });

        await act(async () => {
          await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
            {
              page: SidePanelPages.ViewRecord,
              recordId: 'workflow-1',
              objectNameSingular: 'workflow',
            },
          );
        });

        expect(mockNavigateApp).toHaveBeenCalledTimes(1);
        expect(mockNavigateApp).toHaveBeenCalledWith(
          AppPath.RecordShowPage,
          { objectNameSingular: 'workflow', objectRecordId: 'workflow-1' },
          undefined,
          undefined,
        );
        expect(mockOpenRecordInSidePanel).not.toHaveBeenCalled();
      });
    });
  });

  describe('openSidePanelPage with EditRichText', () => {
    it('should open the rich text editor for a record field', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.EditRichText,
            recordId: 'note-1',
            objectNameSingular: 'note',
            fieldName: 'body',
          },
        );
      });

      expect(mockOpenRichTextInSidePanel).toHaveBeenCalledWith(
        'note-1',
        'note',
        'body',
      );
    });
  });

  describe('openSidePanelPage with ComposeEmail', () => {
    it('should open the email composer with the provided params', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ComposeEmail,
            connectedAccountId: 'account-1',
            defaultTo: 'lead@example.com',
            pageIcon: 'IconMail',
          },
        );
      });

      expect(mockOpenComposeEmailInSidePanel).toHaveBeenCalledWith({
        connectedAccountId: 'account-1',
        threadId: undefined,
        defaultTo: 'lead@example.com',
        defaultSubject: undefined,
        defaultInReplyTo: undefined,
        pageTitle: undefined,
        pageIcon: 'icon-IconMail',
      });
    });
  });

  describe('openSidePanelPage with ViewFrontComponent', () => {
    it('should open a front component with optional record context', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewFrontComponent,
            frontComponentId: 'fc-1',
            pageTitle: 'My Component',
            pageIcon: 'IconBolt',
            recordId: 'lead-1',
            objectNameSingular: 'lead',
          },
        );
      });

      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledWith({
        frontComponentId: 'fc-1',
        pageTitle: 'My Component',
        pageIcon: 'icon-IconBolt',
        resetNavigationStack: undefined,
        recordContext: {
          selectedRecordIds: ['lead-1'],
          objectNameSingular: 'lead',
        },
      });
    });

    it('should pass multiple selected record ids to a front component', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewFrontComponent,
            frontComponentId: 'fc-1',
            pageTitle: 'My Component',
            pageIcon: 'IconBolt',
            selectedRecordIds: ['lead-1', 'lead-2'],
            objectNameSingular: 'lead',
          },
        );
      });

      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledTimes(1);
      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledWith({
        frontComponentId: 'fc-1',
        pageTitle: 'My Component',
        pageIcon: 'icon-IconBolt',
        resetNavigationStack: undefined,
        recordContext: {
          selectedRecordIds: ['lead-1', 'lead-2'],
          objectNameSingular: 'lead',
        },
      });
    });

    it('should retain selected ids without an object name', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewFrontComponent,
            frontComponentId: 'fc-1',
            pageTitle: 'My Component',
            selectedRecordIds: ['lead-1', 'lead-2'],
          },
        );
      });

      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledTimes(1);
      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledWith({
        frontComponentId: 'fc-1',
        pageTitle: 'My Component',
        pageIcon: 'icon-undefined',
        resetNavigationStack: undefined,
        recordContext: {
          objectNameSingular: undefined,
          selectedRecordIds: ['lead-1', 'lead-2'],
        },
      });
    });

    it('should keep the object context when no record id is provided', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openSidePanelPage(
          {
            page: SidePanelPages.ViewFrontComponent,
            frontComponentId: 'fc-1',
            pageTitle: 'My Component',
            pageIcon: 'IconBolt',
            objectNameSingular: 'lead',
          },
        );
      });

      expect(mockOpenFrontComponentInSidePanel).toHaveBeenCalledWith({
        frontComponentId: 'fc-1',
        pageTitle: 'My Component',
        pageIcon: 'icon-IconBolt',
        resetNavigationStack: undefined,
        recordContext: {
          objectNameSingular: 'lead',
          selectedRecordIds: undefined,
        },
      });
    });
  });

  describe('openCommandConfirmationModal', () => {
    it.each([
      { confirmButtonAccent: 'danger' as const, confirmButtonColor: 'danger' },
      { confirmButtonAccent: 'blue' as const, confirmButtonColor: 'accent' },
      {
        confirmButtonAccent: 'default' as const,
        confirmButtonColor: 'neutral',
      },
    ])(
      'maps the $confirmButtonAccent SDK confirmation accent',
      async ({ confirmButtonAccent, confirmButtonColor }) => {
        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
        });

        await act(async () => {
          await result.current.frontComponentHostCommunicationApi.openCommandConfirmationModal(
            {
              title: 'Confirm?',
              subtitle: 'Are you sure?',
              confirmButtonText: 'Yes',
              confirmButtonAccent,
            },
          );
        });

        expect(mockOpenConfirmationModal).toHaveBeenCalledWith({
          caller: {
            type: 'frontComponent',
            frontComponentId: FRONT_COMPONENT_ID,
          },
          title: 'Confirm?',
          subtitle: 'Are you sure?',
          confirmButtonText: 'Yes',
          confirmButtonColor,
        });
      },
    );

    it('should preserve danger as the default confirmation accent', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.openCommandConfirmationModal(
          {
            title: 'Confirm?',
            subtitle: 'Are you sure?',
          },
        );
      });

      expect(mockOpenConfirmationModal).toHaveBeenCalledWith({
        caller: {
          type: 'frontComponent',
          frontComponentId: FRONT_COMPONENT_ID,
        },
        title: 'Confirm?',
        subtitle: 'Are you sure?',
        confirmButtonText: undefined,
        confirmButtonColor: 'danger',
      });
    });
  });

  describe('enqueueSnackbar', () => {
    it.each([
      'success' as const,
      'error' as const,
      'info' as const,
      'warning' as const,
    ])(
      'should forward the %s SDK notification to the toaster',
      async (variant) => {
        const { result } = renderUseFrontComponentExecutionContext({
          frontComponentId: FRONT_COMPONENT_ID,
        });

        await act(async () => {
          await result.current.frontComponentHostCommunicationApi.enqueueSnackbar(
            {
              message: `${variant} message`,
              variant,
              duration: 3000,
              detailedMessage: 'details',
              dedupeKey: 'key-1',
            },
          );
        });

        expect(mockEnqueueToast).toHaveBeenCalledWith({
          children: `${variant} message`,
          status: variant,
          duration: 3000,
          description: 'details',
          dedupeKey: 'key-1',
        });
      },
    );
  });

  describe('unmountFrontComponent', () => {
    it('should call unmountEngineCommand when commandMenuItemId is provided', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        commandMenuItemId: COMMAND_MENU_ITEM_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.unmountFrontComponent();
      });

      expect(mockUnmountEngineCommand).toHaveBeenCalledWith(
        COMMAND_MENU_ITEM_ID,
      );
    });

    it('should not call unmountEngineCommand when commandMenuItemId is undefined', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.unmountFrontComponent();
      });

      expect(mockUnmountEngineCommand).not.toHaveBeenCalled();
    });
  });

  describe('closeSidePanel', () => {
    it('should call closeSidePanelMenu', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.closeSidePanel();
      });

      expect(mockCloseSidePanelMenu).toHaveBeenCalled();
    });
  });

  describe('requestAccessTokenRefresh', () => {
    it('should refresh the access token of the front component application', async () => {
      mockRequestApplicationAccessTokenRefresh.mockResolvedValue(
        'renewed-access-token',
      );

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      let accessToken: string | undefined;

      await act(async () => {
        accessToken =
          await result.current.frontComponentHostCommunicationApi.requestAccessTokenRefresh();
      });

      expect(accessToken).toBe('renewed-access-token');
      expect(mockRequestApplicationAccessTokenRefresh).toHaveBeenCalledWith(
        APPLICATION_ID,
      );
    });
  });

  describe('updateProgress', () => {
    it('should set clamped progress when commandMenuItemId is provided', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        commandMenuItemId: COMMAND_MENU_ITEM_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.updateProgress(
          50,
        );
      });

      expect(mockSetCommandMenuItemProgress).toHaveBeenCalledWith(50);
    });

    it('should clamp progress to 0 when negative value is provided', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        commandMenuItemId: COMMAND_MENU_ITEM_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.updateProgress(
          -10,
        );
      });

      expect(mockSetCommandMenuItemProgress).toHaveBeenCalledWith(0);
    });

    it('should clamp progress to 100 when value exceeds 100', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        commandMenuItemId: COMMAND_MENU_ITEM_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.updateProgress(
          150,
        );
      });

      expect(mockSetCommandMenuItemProgress).toHaveBeenCalledWith(100);
    });
  });

  describe('uploadFile', () => {
    const buildRecordedBlob = () =>
      new Blob(['recorded-bytes'], { type: 'audio/webm' });

    beforeEach(() => {
      // clearAllMocks keeps resolved values; reset so these tests stay order-independent.
      mockDirectUploadFile.mockReset();
    });

    it('should upload a blob into a FILES field and return the stored file', async () => {
      mockDirectUploadFile.mockResolvedValue({
        id: 'file-1',
        path: 'files-field/file-1.webm',
        url: 'https://example.com/files/file-1.webm',
        size: 14,
      });

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const uploadResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          { fieldMetadataId: 'files-field-id', fileName: 'note.webm' },
        );

      expect(mockDirectUploadFile).toHaveBeenCalledWith(
        expect.any(File),
        expect.objectContaining({ fieldMetadataId: 'files-field-id' }),
      );
      expect(uploadResult).toEqual({
        status: 'uploaded',
        file: {
          fileId: 'file-1',
          path: 'files-field/file-1.webm',
          url: 'https://example.com/files/file-1.webm',
          size: 14,
          mimeType: 'audio/webm',
        },
      });

      const [uploadedFile] = mockDirectUploadFile.mock.calls[0];
      expect(uploadedFile.name).toBe('note.webm');
    });

    it('should upload into the field an app names by universal identifier', async () => {
      mockDirectUploadFile.mockResolvedValue({
        id: 'file-1',
        path: 'files-field/file-1.webm',
        url: 'https://example.com/files/file-1.webm',
        size: 14,
      });

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const uploadResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          {
            fieldMetadataUniversalIdentifier:
              'files-field-universal-identifier',
          },
        );

      expect(mockDirectUploadFile).toHaveBeenCalledWith(
        expect.any(File),
        expect.objectContaining({ fieldMetadataId: 'files-field-id' }),
      );
      expect(uploadResult).toMatchObject({ status: 'uploaded' });
    });

    it('should reject a universal identifier no field has without uploading', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const uploadResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          { fieldMetadataUniversalIdentifier: 'unknown-universal-identifier' },
        );

      expect(uploadResult).toEqual({
        status: 'failed',
        reason: 'invalid-params',
      });
      expect(mockDirectUploadFile).not.toHaveBeenCalled();
    });

    it('should reject non-FILES fields without uploading', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const uploadResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          { fieldMetadataId: 'text-field-id' },
        );

      expect(uploadResult).toEqual({
        status: 'failed',
        reason: 'invalid-params',
      });
      expect(mockDirectUploadFile).not.toHaveBeenCalled();
    });

    it('should reject malformed arguments without uploading', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const emptyBlobResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          new Blob([], { type: 'audio/webm' }),
          { fieldMetadataId: 'files-field-id' },
        );
      const missingFieldResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          { fieldMetadataId: '' },
        );

      expect(emptyBlobResult).toEqual({
        status: 'failed',
        reason: 'invalid-params',
      });
      expect(missingFieldResult).toEqual({
        status: 'failed',
        reason: 'invalid-params',
      });
      expect(mockDirectUploadFile).not.toHaveBeenCalled();
    });

    it('should strip path separators from the file name and fall back when empty', async () => {
      mockDirectUploadFile.mockResolvedValue({
        id: 'file-2',
        path: 'files-field/file-2.webm',
        url: 'https://example.com/files/file-2.webm',
        size: 14,
      });

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await result.current.frontComponentHostCommunicationApi.uploadFile(
        buildRecordedBlob(),
        { fieldMetadataId: 'files-field-id', fileName: '../../etc/passwd' },
      );

      const [traversalFile] = mockDirectUploadFile.mock.calls[0];
      expect(traversalFile.name).toBe('....etcpasswd');

      await result.current.frontComponentHostCommunicationApi.uploadFile(
        buildRecordedBlob(),
        { fieldMetadataId: 'files-field-id', fileName: '///' },
      );

      const [fallbackFile] = mockDirectUploadFile.mock.calls[1];
      expect(fallbackFile.name).toMatch(/^upload-.*\.webm$/);
    });

    it('should report upload failures as upload-failed', async () => {
      mockDirectUploadFile.mockRejectedValue(new Error('network down'));

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const uploadResult =
        await result.current.frontComponentHostCommunicationApi.uploadFile(
          buildRecordedBlob(),
          { fieldMetadataId: 'files-field-id' },
        );

      expect(uploadResult).toEqual({
        status: 'failed',
        reason: 'upload-failed',
      });
    });
  });

  describe('answerToolCallApproval', () => {
    const PENDING_TOOL_CALL = {
      toolCallId: 'call-1',
      toolName: 'app_tool_decide_cal_booking',
      status: 'approval-requested' as const,
      input: { bookingId: 'booking-1', decision: 'APPROVE' },
    };

    it('hands the answer to the approval card while the call awaits approval', async () => {
      const onToolCallApprovalAnswer = jest.fn();
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        toolCall: PENDING_TOOL_CALL,
        onToolCallApprovalAnswer,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.answerToolCallApproval(
          {
            decision: 'approve',
            arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
          },
        );
      });

      expect(onToolCallApprovalAnswer).toHaveBeenCalledTimes(1);
      expect(onToolCallApprovalAnswer).toHaveBeenCalledWith({
        decision: 'approve',
        arguments: { bookingId: 'booking-1', decision: 'DECLINE' },
      });
    });

    it('ignores an answer once the call has been answered', async () => {
      const onToolCallApprovalAnswer = jest.fn();
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        toolCall: { ...PENDING_TOOL_CALL, status: 'approval-responded' },
        onToolCallApprovalAnswer,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.answerToolCallApproval(
          { decision: 'reject' },
        );
      });

      expect(onToolCallApprovalAnswer).not.toHaveBeenCalled();
    });

    it('ignores a malformed answer', async () => {
      const onToolCallApprovalAnswer = jest.fn();
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
        toolCall: PENDING_TOOL_CALL,
        onToolCallApprovalAnswer,
      });
      const { answerToolCallApproval } =
        result.current.frontComponentHostCommunicationApi;

      await act(async () => {
        // @ts-expect-error the worker can send any payload
        await answerToolCallApproval({ decision: 'maybe' });
        await answerToolCallApproval({
          decision: 'approve',
          // @ts-expect-error the worker can send any payload
          arguments: ['DECLINE'],
        });
      });

      expect(onToolCallApprovalAnswer).not.toHaveBeenCalled();
    });
  });

  describe('copyToClipboard', () => {
    it('should copy the provided text through the silent clipboard helper', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          'hello clipboard',
        );
      });

      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenCalledWith(
        'hello clipboard',
      );
    });

    it.each([
      ['empty string', ''],
      ['number', 123],
      ['object', { malicious: true }],
      ['undefined', undefined],
      ['null', null],
    ])('should silently drop non-string payloads (%s)', async (_, value) => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          value as never,
        );
      });

      expect(mockCopyToClipboardWithoutSuccessToast).not.toHaveBeenCalled();
    });

    it('should silently drop payloads exceeding the maximum length', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      const oversizedPayload = 'a'.repeat(64 * 1024 + 1);

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          oversizedPayload,
        );
      });

      expect(mockCopyToClipboardWithoutSuccessToast).not.toHaveBeenCalled();
    });

    it('should rate-limit consecutive calls within one second', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          'first',
        );
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          'second',
        );
      });

      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenCalledTimes(1);
      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenCalledWith(
        'first',
      );
    });

    it('should allow a follow-up call once the rate-limit window has passed', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      let currentTimeMs = 0;
      const dateNowSpy = jest
        .spyOn(Date, 'now')
        .mockImplementation(() => currentTimeMs);

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          'first',
        );
      });

      currentTimeMs = 1500;

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.copyToClipboard(
          'second',
        );
      });

      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenCalledTimes(2);
      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenNthCalledWith(
        1,
        'first',
      );
      expect(mockCopyToClipboardWithoutSuccessToast).toHaveBeenNthCalledWith(
        2,
        'second',
      );

      dateNowSpy.mockRestore();
    });
  });

  describe('storage', () => {
    it('should namespace writes by application, user and storage type', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.storageSet({
          storageType: 'localStorage',
          key: 'theme',
          serializedValue: '"dark"',
        });
      });

      expect(mockStorageSet).toHaveBeenCalledWith({
        namespace: STORAGE_NAMESPACE,
        storageType: 'localStorage',
        key: 'theme',
        serializedValue: '"dark"',
      });
      expect(result.current.storageNamespace).toBe(STORAGE_NAMESPACE);
    });

    it('should forward delete and clear with the namespace applied', async () => {
      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      await act(async () => {
        await result.current.frontComponentHostCommunicationApi.storageDelete({
          storageType: 'localStorage',
          key: 'theme',
        });
        await result.current.frontComponentHostCommunicationApi.storageClear({
          storageType: 'sessionStorage',
        });
      });

      expect(mockStorageDelete).toHaveBeenCalledWith({
        namespace: STORAGE_NAMESPACE,
        storageType: 'localStorage',
        key: 'theme',
      });
      expect(mockStorageClear).toHaveBeenCalledWith({
        namespace: STORAGE_NAMESPACE,
        storageType: 'sessionStorage',
      });
    });

    it('should reject writes and expose no namespace when signed out', async () => {
      mockCurrentUser = null;

      const { result } = renderUseFrontComponentExecutionContext({
        frontComponentId: FRONT_COMPONENT_ID,
      });

      expect(result.current.storageNamespace).toBeUndefined();

      await expect(
        result.current.frontComponentHostCommunicationApi.storageSet({
          storageType: 'localStorage',
          key: 'theme',
          serializedValue: '"dark"',
        }),
      ).rejects.toThrow('Device storage requires a signed-in user');

      expect(mockStorageSet).not.toHaveBeenCalled();
    });
  });
});
