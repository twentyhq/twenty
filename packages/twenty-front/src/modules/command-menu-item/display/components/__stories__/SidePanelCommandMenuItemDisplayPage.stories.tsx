import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { Provider as JotaiProvider } from 'jotai';
import { HttpResponse, graphql } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { overrideMediaQueryMatches } from 'twenty-ui/testing';
import { MOBILE_MEDIA_QUERY } from 'twenty-ui/utilities';
import { expect, fn, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { EMPTY_COMMAND_MENU_CONTEXT_API } from '@/command-menu-item/constants/EmptyCommandMenuContextApi';
import { CommandMenuContext } from '@/command-menu-item/contexts/CommandMenuContext';
import { SidePanelCommandMenuItemDisplayPage } from '@/command-menu-item/display/components/SidePanelCommandMenuItemDisplayPage';
import { commandMenuPinnedInlineLayoutFamilyState } from '@/command-menu-item/display/states/commandMenuPinnedInlineLayoutFamilyState';
import { CommandMenuComponentInstanceContext } from '@/command-menu/states/contexts/CommandMenuComponentInstanceContext';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { SIDE_PANEL_FOCUS_ID } from '@/side-panel/constants/SidePanelFocusId';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelSearchState } from '@/side-panel/states/sidePanelSearchState';
import { isNavigationDrawerExpandedState } from '@/ui/navigation/states/isNavigationDrawerExpanded';
import { navigationDrawerActiveTabState } from '@/ui/navigation/states/navigationDrawerActiveTabState';
import { NAVIGATION_DRAWER_TABS } from '@/ui/navigation/states/navigationDrawerTabs';
import { BaseThemeProvider } from '@/ui/theme/components/BaseThemeProvider';
import { persistedColorSchemeState } from '@/ui/theme/states/persistedColorSchemeState';
import { focusStackState } from '@/ui/utilities/focus/states/focusStackState';
import { FocusComponentType } from '@/ui/utilities/focus/types/FocusComponentType';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { type CommandMenuContextApi } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import {
  CommandMenuItemAvailabilityType,
  EngineComponentKey,
  PermissionFlagType,
  type CommandMenuItemFieldsFragment,
} from '~/generated-metadata/graphql';
import { ToastStoryContainer } from '~/testing/components/ToastStoryContainer';
import { ContextStoreDecorator } from '~/testing/decorators/ContextStoreDecorator';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedCompanyRecords } from '~/testing/mock-data/generated/data/companies/mock-companies-data';
import { mockedViews } from '~/testing/mock-data/generated/metadata/views/mock-views-data';
import {
  mockCurrentWorkspace,
  mockedWorkspaceMemberData,
} from '~/testing/mock-data/users';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';
import { type ColorScheme } from '@/ui/theme/types/ColorScheme';

const PINNED_ITEM_WIDTH = 100;

const createCommandMenuItem = (
  overrides: Partial<CommandMenuItemFieldsFragment> &
    Pick<CommandMenuItemFieldsFragment, 'id' | 'label'>,
): CommandMenuItemFieldsFragment => ({
  __typename: 'CommandMenuItem',
  universalIdentifier: null,
  applicationId: null,
  coreWorkflowVersionId: null,
  conditionalPinnedExpression: null,
  conditionalAvailability: null,
  conditionalPinned: null,
  navigationTargetObjectMetadataId: null,
  pageLayoutId: null,
  isActive: true,
  workflowVersionId: null,
  frontComponentId: null,
  frontComponent: null,
  engineComponentKey: EngineComponentKey.GO_TO_PEOPLE,
  icon: 'IconUser',
  shortLabel: overrides.label,
  position: 1,
  isPinned: false,
  hotKeys: null,
  conditionalAvailabilityExpression: null,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL,
  availabilityObjectMetadataId: null,
  availabilityNativePageKey: null,
  payload: null,
  ...overrides,
});

const PINNED_ITEMS = [
  createCommandMenuItem({
    id: 'story-pinned-add-to-favorites',
    label: 'Add to favorites',
    icon: 'IconHeart',
    engineComponentKey: EngineComponentKey.ADD_TO_FAVORITES,
    isPinned: true,
  }),
  createCommandMenuItem({
    id: 'story-pinned-delete',
    label: 'Delete',
    icon: 'IconTrash',
    engineComponentKey: EngineComponentKey.DELETE_SINGLE_RECORD,
    isPinned: true,
  }),
];

const OTHER_ITEM = createCommandMenuItem({
  id: 'story-import-records',
  label: 'Import records',
  icon: 'IconFileImport',
  engineComponentKey: EngineComponentKey.IMPORT_RECORDS,
});

const NAVIGATION_ITEM = createCommandMenuItem({
  id: 'story-go-to-people',
  label: 'Go to People',
});

const SEARCH_RECORDS_ITEM = createCommandMenuItem({
  id: 'story-search-records',
  label: 'Search records',
  icon: 'IconSearch',
  engineComponentKey: EngineComponentKey.SEARCH_RECORDS,
});

const NEW_AI_CHAT_ITEM = createCommandMenuItem({
  id: 'story-new-ai-chat',
  label: 'New chat',
  icon: 'IconMessageCirclePlus',
  engineComponentKey: EngineComponentKey.NEW_AI_CHAT,
});

const OPEN_CHAT_ITEM = createCommandMenuItem({
  id: 'story-open-chat',
  label: 'Open chat',
  icon: 'IconMessage',
  engineComponentKey: EngineComponentKey.VIEW_PREVIOUS_AI_CHATS,
});

const SELECTION_ITEM = createCommandMenuItem({
  id: 'story-update-records',
  label: 'Update records',
  icon: 'IconEdit',
  engineComponentKey: EngineComponentKey.UPDATE_MULTIPLE_RECORDS,
  availabilityType: CommandMenuItemAvailabilityType.RECORD_SELECTION,
});

const CURRENT_VIEW_ITEM = createCommandMenuItem({
  id: 'story-export-view',
  label: 'Export view',
  icon: 'IconFileExport',
  engineComponentKey: EngineComponentKey.EXPORT_VIEW,
  availabilityType: CommandMenuItemAvailabilityType.GLOBAL_OBJECT_CONTEXT,
});

const PROSPECTS_VIEW: ViewWithRelations = {
  ...mockedViews.find((view) => view.name === 'All Companies')!,
  name: 'Prospects',
};

const SELECTED_COMPANIES = mockedCompanyRecords.slice(0, 5);

const SelectedCompaniesInProspectsViewDecorator: Decorator = (Story) => {
  for (const company of SELECTED_COMPANIES) {
    jotaiStore.set(recordStoreFamilyState.atomFamily(company.id), company);
  }

  jotaiStore.set(
    contextStoreTargetedRecordsRuleComponentState.atomFamily({
      instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
    }),
    {
      mode: 'selection',
      selectedRecordIds: SELECTED_COMPANIES.map((company) => company.id),
    },
  );

  setTestViewsInMetadataStore(jotaiStore, [PROSPECTS_VIEW]);

  jotaiStore.set(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
    }),
    PROSPECTS_VIEW.id,
  );

  return <Story />;
};

const FALLBACK_ITEM = createCommandMenuItem({
  id: 'story-search-records-fallback',
  label: 'Search records',
  icon: 'IconSearch',
  engineComponentKey: EngineComponentKey.SEARCH_RECORDS_FALLBACK,
  availabilityType: CommandMenuItemAvailabilityType.FALLBACK,
});

type CreateDecoratorParams = {
  commandMenuItems: CommandMenuItemFieldsFragment[];
  sidePanelSearch: string;
  commandMenuContextApi?: CommandMenuContextApi;
  pinnedItemsContainerWidth?: number;
  isNavigationDrawerExpanded?: boolean;
  isInPreviewMode?: boolean;
  pathname?: string;
  colorScheme?: ColorScheme;
  permissionFlags?: PermissionFlagType[];
};

const createDecorator = ({
  commandMenuItems,
  sidePanelSearch,
  commandMenuContextApi = EMPTY_COMMAND_MENU_CONTEXT_API,
  pinnedItemsContainerWidth = 1000,
  isNavigationDrawerExpanded = true,
  isInPreviewMode = false,
  pathname = '/objects/companies',
  colorScheme = 'System',
  permissionFlags,
}: CreateDecoratorParams): Decorator => {
  const currentUserWorkspace = isDefined(permissionFlags)
    ? { permissionFlags, objectRecordsPermissions: [] }
    : null;

  return (Story) => {
    jotaiStore.set(sidePanelSearchState.atom, sidePanelSearch);
    jotaiStore.set(isSidePanelOpenedState.atom, true);
    jotaiStore.set(currentUserWorkspaceState.atom, currentUserWorkspace);
    jotaiStore.set(currentWorkspaceState.atom, mockCurrentWorkspace);
    jotaiStore.set(currentWorkspaceMemberState.atom, {
      ...mockedWorkspaceMemberData,
      colorScheme,
    });
    jotaiStore.set(persistedColorSchemeState.atom, colorScheme);
    jotaiStore.set(focusStackState.atom, [
      {
        focusId: SIDE_PANEL_FOCUS_ID,
        componentInstance: {
          componentType: FocusComponentType.SIDE_PANEL,
          componentInstanceId: SIDE_PANEL_FOCUS_ID,
        },
        globalHotkeysConfig: {
          enableGlobalHotkeysWithModifiers: true,
          enableGlobalHotkeysConflictingWithKeyboard: true,
        },
      },
    ]);
    jotaiStore.set(
      isNavigationDrawerExpandedState.atom,
      isNavigationDrawerExpanded,
    );
    jotaiStore.set(
      navigationDrawerActiveTabState.atom,
      NAVIGATION_DRAWER_TABS.AI_CHAT_HISTORY,
    );
    jotaiStore.set(
      commandMenuPinnedInlineLayoutFamilyState.atomFamily(
        `page-header-${MAIN_CONTEXT_STORE_INSTANCE_ID}`,
      ),
      {
        containerWidth: pinnedItemsContainerWidth,
        commandMenuItemWidthsByKey: Object.fromEntries(
          PINNED_ITEMS.map((item) => [item.id, PINNED_ITEM_WIDTH]),
        ),
      },
    );

    return (
      <JotaiProvider store={jotaiStore}>
        <MemoryRouter initialEntries={[pathname]}>
          <CommandMenuComponentInstanceContext.Provider
            value={{ instanceId: 'story-command-menu' }}
          >
            <CommandMenuContext.Provider
              value={{
                displayType: 'listItem',
                containerType: CommandMenuItemContainerType.CommandMenuList,
                commandMenuItems,
                commandMenuContextApi,
                isInPreviewMode,
              }}
            >
              <BaseThemeProvider>
                <ToastStoryContainer>
                  <Story />
                </ToastStoryContainer>
              </BaseThemeProvider>
            </CommandMenuContext.Provider>
          </CommandMenuComponentInstanceContext.Provider>
        </MemoryRouter>
      </JotaiProvider>
    );
  };
};

const meta: Meta<typeof SidePanelCommandMenuItemDisplayPage> = {
  title: 'Modules/CommandMenu/SidePanelCommandMenuItemDisplayPage',
  component: SidePanelCommandMenuItemDisplayPage,
  beforeEach: ({ parameters }) =>
    overrideMediaQueryMatches({
      [MOBILE_MEDIA_QUERY]: parameters.isMobile === true,
    }),
  decorators: [
    ContextStoreDecorator,
    ChatObjectMetadataDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
  ],
};

export default meta;

type Story = StoryObj<typeof SidePanelCommandMenuItemDisplayPage>;

export const EmptySearchWithAllPinnedItemsInHeader: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, FALLBACK_ITEM],
      sidePanelSearch: '',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Collapse sidebar')).toBeVisible();
    await waitFor(() => {
      expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
    });
    expect(await canvas.findByText('Delete')).toBeVisible();
  },
};

export const WhitespaceOnlySearchWithAllPinnedItemsInHeader: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, FALLBACK_ITEM],
      sidePanelSearch: '   ',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Collapse sidebar')).toBeVisible();
    await waitFor(() => {
      expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
    });
    expect(await canvas.findByText('Delete')).toBeVisible();
  },
};

export const EmptySearchWithOverflowingPinnedItems: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM],
      sidePanelSearch: '',
      pinnedItemsContainerWidth: PINNED_ITEM_WIDTH,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Delete')).toBeVisible();
    expect(await canvas.findByText('Import records')).toBeVisible();
    await waitFor(() => {
      expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
    });
  },
};

export const SearchWithMatchingItems: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'delete',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Delete')).toBeVisible();
    await waitFor(() => {
      expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
      expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
    });
  },
};

export const SearchWithoutMatchingItemsAndWithoutFallback: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM],
      sidePanelSearch: 'nothing matches this',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('No records found')).toBeVisible();
    expect(canvas.queryByText('Collapse sidebar')).not.toBeInTheDocument();
    expect(canvas.queryByText('Expand sidebar')).not.toBeInTheDocument();
  },
};

export const SearchWithoutMatchingItemsAndWithFallback: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'nothing matches this',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('No records found')).toBeVisible();
    expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
  },
};

export const SearchWithoutMatchingItemsOffersAskAi: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'mike',
      pinnedItemsContainerWidth: 1000,
      permissionFlags: [PermissionFlagType.AI],
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('“mike”')).toBeVisible();
    expect(canvas.getAllByText('Ask AI')).toHaveLength(2);
    expect(await canvas.findByText('No records found')).toBeVisible();
    expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
  },
};

export const SearchKeepsMatchingSearchCommand: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, SEARCH_RECORDS_ITEM],
      sidePanelSearch: 'search',
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Search records')).toBeVisible();
  },
};

export const SearchKeepsMatchingAiCommands: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, NEW_AI_CHAT_ITEM, OPEN_CHAT_ITEM],
      commandMenuContextApi: {
        ...EMPTY_COMMAND_MENU_CONTEXT_API,
        featureFlags: { IS_AI_CHAT_INBOX_ENABLED: true },
      },
      sidePanelSearch: 'chat',
      permissionFlags: [PermissionFlagType.AI],
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Inbox')).toBeVisible();
    expect(canvas.getByText('New chat')).toBeVisible();
    expect(canvas.getByText('Open chat')).toBeVisible();
    expect(canvas.getAllByText('Ask AI')).toHaveLength(2);
    expect(canvas.getByText('“chat”')).toBeVisible();
  },
};

export const NavigationSitsLastAtRest: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM, NAVIGATION_ITEM],
      sidePanelSearch: '',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Import records')).toBeVisible();

    const headings = canvas.getAllByText(
      /^(Selection|Object: Companies|Workspace|Go to)$/,
    );

    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Selection',
      'Object: Companies',
      'Workspace',
      'Go to',
    ]);

    expect(
      canvas.queryByRole('button', { name: 'Go to People' }),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole('button', { name: 'Expand Go to' }));

    expect(
      await canvas.findByRole('button', { name: 'Go to People' }),
    ).toBeVisible();
    expect(
      canvas.getByRole('button', { name: 'Collapse Go to' }),
    ).toBeVisible();
  },
};

export const SectionHeadersShowTheirContext: Story = {
  decorators: [
    SelectedCompaniesInProspectsViewDecorator,
    createDecorator({
      commandMenuItems: [SELECTION_ITEM, CURRENT_VIEW_ITEM, OTHER_ITEM],
      sidePanelSearch: '',
      commandMenuContextApi: {
        ...EMPTY_COMMAND_MENU_CONTEXT_API,
        numberOfSelectedRecords: SELECTED_COMPANIES.length,
      },
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Selection: 5 Companies')).toBeVisible();

    const headings = canvas.getAllByText(
      /^(Selection: 5 Companies|View: Prospects|Object: Companies)$/,
    );

    expect(headings.map((heading) => heading.textContent)).toEqual([
      'Selection: 5 Companies',
      'View: Prospects',
      'Object: Companies',
    ]);
  },
};

export const NavigationIsFoundBySearch: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [...PINNED_ITEMS, OTHER_ITEM, NAVIGATION_ITEM],
      sidePanelSearch: 'people',
      pinnedItemsContainerWidth: 1000,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Go to People')).toBeVisible();
    await waitFor(() => {
      expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
    });
  },
};

export const CollapseSidebar: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'COLLAPSE',
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
    await userEvent.click(await canvas.findByText('Collapse sidebar'));

    expect(jotaiStore.get(isNavigationDrawerExpandedState.atom)).toBe(false);
    expect(jotaiStore.get(navigationDrawerActiveTabState.atom)).toBe(
      NAVIGATION_DRAWER_TABS.NAVIGATION_MENU,
    );
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  },
};

export const ExpandSidebar: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'expand',
      isNavigationDrawerExpanded: false,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.queryByText('Collapse sidebar')).not.toBeInTheDocument();
    await userEvent.click(await canvas.findByText('Expand sidebar'));

    expect(jotaiStore.get(isNavigationDrawerExpandedState.atom)).toBe(true);
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  },
};

export const SearchSidebar: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: 'sidebar',
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Collapse sidebar')).toBeVisible();
    expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
    expect(canvas.queryByText('No results found')).not.toBeInTheDocument();
  },
};

export const SearchSidebarWithCaseAndWhitespace: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM, FALLBACK_ITEM],
      sidePanelSearch: ' SIDEBAR ',
    }),
  ],
  play: SearchSidebar.play,
};

export const HiddenOnMobile: Story = {
  parameters: { isMobile: true },
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM],
      sidePanelSearch: 'sidebar',
    }),
  ],
  play: SearchWithoutMatchingItemsAndWithoutFallback.play,
};

export const HiddenInSettings: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM],
      sidePanelSearch: 'sidebar',
      pathname: '/settings/profile',
    }),
  ],
  play: HiddenOnMobile.play,
};

export const HiddenInLayoutPreview: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [OTHER_ITEM],
      sidePanelSearch: 'sidebar',
      isInPreviewMode: true,
    }),
  ],
  play: HiddenOnMobile.play,
};

export const CopyLinkToPage: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [FALLBACK_ITEM],
      sidePanelSearch: ' COPY LINK ',
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const writeText = spyOn(
      navigator.clipboard,
      'writeText',
    ).mockResolvedValue();

    try {
      expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
      await userEvent.click(await canvas.findByText('Copy link to page'));

      expect(writeText).toHaveBeenCalledWith(window.location.href);
      await waitFor(() => {
        expect(canvas.getByText('Link copied to clipboard')).toBeVisible();
      });
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
    } finally {
      writeText.mockRestore();
    }
  },
};

export const CopyLinkToPageWithKeyboard: Story = {
  decorators: CopyLinkToPage.decorators,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const writeText = spyOn(
      navigator.clipboard,
      'writeText',
    ).mockResolvedValue();

    try {
      expect(await canvas.findByText('Copy link to page')).toBeVisible();
      await userEvent.keyboard('{Enter}');

      expect(writeText).toHaveBeenCalledWith(window.location.href);
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
    } finally {
      writeText.mockRestore();
    }
  },
};

const createThemeStory = (colorScheme: ColorScheme, label: string): Story => {
  const updateWorkspaceMemberSettings = fn();

  return {
    decorators: [
      createDecorator({
        commandMenuItems: [FALLBACK_ITEM],
        sidePanelSearch: ' THEME ',
        colorScheme: colorScheme === 'System' ? 'Dark' : 'System',
      }),
    ],
    parameters: {
      msw: {
        handlers: [
          graphql.mutation('UpdateWorkspaceMemberSettings', ({ variables }) => {
            updateWorkspaceMemberSettings(variables.input);

            return HttpResponse.json({
              data: { updateWorkspaceMemberSettings: true },
            });
          }),
        ],
      },
    },
    play: async ({ canvasElement }) => {
      const canvas = within(canvasElement);

      expect(canvas.queryByText('Search records')).not.toBeInTheDocument();
      await userEvent.click(await canvas.findByText(label));

      await waitFor(() => {
        expect(canvas.queryByText(label)).not.toBeInTheDocument();
        expect(updateWorkspaceMemberSettings).toHaveBeenCalledWith({
          workspaceMemberId: mockedWorkspaceMemberData.id,
          update: { colorScheme },
        });
      });
      expect(
        jotaiStore.get(currentWorkspaceMemberState.atom)?.colorScheme,
      ).toBe(colorScheme);
      expect(jotaiStore.get(persistedColorSchemeState.atom)).toBe(colorScheme);
      const isDarkTheme =
        colorScheme === 'Dark' ||
        (colorScheme === 'System' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches);

      expect(canvasElement.ownerDocument.documentElement).toHaveClass(
        isDarkTheme ? 'dark' : 'light',
      );
      expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
    },
  };
};

export const ChangeThemeToLight = createThemeStory(
  'Light',
  'Change theme to light',
);
export const ChangeThemeToDark = createThemeStory(
  'Dark',
  'Change theme to dark',
);
export const ChangeThemeToSystem = createThemeStory(
  'System',
  'Change theme to system',
);

export const ChangeThemeFailure: Story = {
  decorators: ChangeThemeToDark.decorators,
  parameters: {
    msw: {
      handlers: [
        graphql.mutation('UpdateWorkspaceMemberSettings', () =>
          HttpResponse.json({
            errors: [
              {
                message: 'Permission denied',
                extensions: {
                  userFriendlyMessage:
                    'You do not have permission to update this workspace member.',
                },
              },
            ],
          }),
        ),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(await canvas.findByText('Change theme to dark'));

    await waitFor(() => {
      expect(
        canvas.getByText(
          'You do not have permission to update this workspace member.',
        ),
      ).toBeVisible();
    });
    expect(jotaiStore.get(currentWorkspaceMemberState.atom)?.colorScheme).toBe(
      'System',
    );
    expect(jotaiStore.get(persistedColorSchemeState.atom)).toBe('System');
    expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(false);
  },
};

export const AppActionsHiddenInLayoutPreview: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [],
      sidePanelSearch: '',
      isInPreviewMode: true,
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(canvas.queryByText('Copy link to page')).not.toBeInTheDocument();
    expect(canvas.queryByText(/Change theme to/)).not.toBeInTheDocument();
    expect(canvas.queryByText('Collapse sidebar')).not.toBeInTheDocument();
  },
};

export const SettingsSubPageCommandsInSettingsSection: Story = {
  decorators: [
    createDecorator({
      commandMenuItems: [
        createCommandMenuItem({
          id: 'story-go-to-settings',
          label: 'Go to Settings',
          icon: 'IconSettings',
          engineComponentKey: EngineComponentKey.NAVIGATION,
          payload: {
            __typename: 'PathCommandMenuItemPayload',
            path: '/settings/profile',
          },
        }),
        createCommandMenuItem({
          id: 'story-go-to-settings-experience',
          label: 'Go to Experience',
          icon: 'IconColorSwatch',
          engineComponentKey: EngineComponentKey.NAVIGATION,
          payload: {
            __typename: 'PathCommandMenuItemPayload',
            path: '/settings/experience',
          },
        }),
      ],
      sidePanelSearch: 'go to',
    }),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText('Go to Experience')).toBeVisible();
    expect(canvas.getByText('Go to Settings')).toBeVisible();
    expect(canvas.getAllByText('Settings')).toHaveLength(1);
  },
};
