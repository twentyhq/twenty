import { HelmetProvider } from '@dr.pogodin/react-helmet';
import { styled } from '@linaria/react';
import {
  type Decorator,
  type Meta,
  type StoryObj,
} from '@storybook/react-vite';
import { graphql, HttpResponse } from 'msw';
import { MotionGlobalConfig } from 'framer-motion';
import { Suspense } from 'react';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import {
  AppPath,
  ObjectOpenRecordIn,
  type RecordGqlOperationOrderBy,
  StandardObjectNameSingular,
  SidePanelPages,
} from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  getAppPath,
  isDefined,
} from 'twenty-shared/utils';
import { Button } from 'twenty-ui/primitives/input';
import { ComponentDecorator } from 'twenty-ui/testing';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 as uuidv4 } from 'uuid';
import { AGENT_CHAT_THREAD_PRESET_FILTER } from 'twenty-shared/ai';

import { WorkspaceRouteObjectsContext } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { RouteContextStoreProvider } from '@/context-store/components/RouteContextStoreProvider';
import { aiChatThreadObjectMetadataItemSelector } from '@/ai-chat/threads/states/selectors/aiChatThreadObjectMetadataItemSelector';
import { InboxViewFallbackOrderEffect } from '@/inbox/components/InboxViewFallbackOrderEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { INBOX_LAYOUT } from '@/inbox/constants/InboxLayout';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { ViewType } from '@/views/types/ViewType';
import { type ViewWithRelations } from '@/views/types/ViewWithRelations';
import { INBOX_LIST_PANE_WIDTH } from '@/inbox/constants/InboxListPaneWidth';
import { AI_CHAT_NEW_THREAD_PATH_SEGMENT } from '@/ai-chat/constants/AiChatNewThreadPathSegment';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';
import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { inboxThreadListFamilyState } from '@/inbox/states/inboxThreadListFamilyState';
import { getInboxThreadListSourceKey } from '@/inbox/utils/getInboxThreadListSourceKey';
import { aiChatThreadParticipantsState } from '@/ai-chat/threads/states/aiChatThreadParticipantsState';
import { inboxLayoutState } from '@/inbox/states/inboxLayoutState';
import { initializeNewAiChatStory } from '@/inbox/testing/initializeNewAiChatStory';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { SplitView } from '@/object-record/record-split-view/components/SplitView';
import { splitViewHiddenPaneFamilyState } from '@/object-record/record-split-view/states/splitViewHiddenPaneFamilyState';
import { getRecordConnectionFromRecords } from '@/object-record/cache/utils/getRecordConnectionFromRecords';
import { type RecordGqlConnection } from '@/object-record/graphql/types/RecordGqlConnection';
import { recordStoreFamilyState } from '@/object-record/record-store/states/recordStoreFamilyState';
import { useOpenAskAiPageInSidePanel } from '@/side-panel/hooks/useOpenAskAiPageInSidePanel';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { FeatureFlagKey, ViewPresetFilter } from '~/generated-metadata/graphql';
import { InboxPage } from '~/pages/inbox/InboxPage';
import { RecordIndexPage } from '~/pages/object-record/RecordIndexPage';
import { RecordShowPage } from '~/pages/object-record/RecordShowPage';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { setTestViewsInMetadataStore } from '~/testing/utils/setTestViewsInMetadataStore';
import { MemoryRouterAppNavigatorProvider } from '~/testing/components/MemoryRouterAppNavigatorProvider';
import { TEST_CHAT_OBJECT_METADATA_ID } from '~/testing/constants/TestChatObjectMetadataId';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { RootDecorator } from '~/testing/decorators/RootDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { setTestObjectMetadataItemsInMetadataStore } from '~/testing/utils/setTestObjectMetadataItemsInMetadataStore';

const FIRST_THREAD_ID = '20202020-0000-4000-8000-0000000000aa';
const SECOND_THREAD_ID = '20202020-0000-4000-8000-0000000000bb';
const FIRST_THREAD_TITLE = 'Qualify the lead';
const SECOND_THREAD_TITLE = 'Prepare the customer call';
const THREAD_ACTIVITY_AT = '2026-10-21T09:00:00.000Z';
const THREAD_ARCHIVED_AT = '2026-10-21T11:00:00.000Z';
const THREAD_NEW_ACTIVITY_AT = '2026-10-21T12:00:00.000Z';
const threadLastActivityAtById = new Map<string, string>();
const NEW_CHAT_PATH = getAppPath(AppPath.AiChatInbox, {
  threadId: AI_CHAT_NEW_THREAD_PATH_SEGMENT,
});
const THREADS: AiChatThreadRecord[] = [
  {
    __typename: 'InboxThread',
    id: FIRST_THREAD_ID,
    title: FIRST_THREAD_TITLE,
    createdAt: THREAD_ACTIVITY_AT,
    updatedAt: THREAD_ACTIVITY_AT,
    lastActivityAt: THREAD_ACTIVITY_AT,
    deletedAt: null,
  },
  {
    __typename: 'InboxThread',
    id: SECOND_THREAD_ID,
    title: SECOND_THREAD_TITLE,
    createdAt: THREAD_ACTIVITY_AT,
    updatedAt: THREAD_ACTIVITY_AT,
    lastActivityAt: THREAD_ACTIVITY_AT,
    deletedAt: null,
  },
];

const StyledInboxStory = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
`;

const StyledInboxStoryPanes = styled.div`
  display: flex;
  flex: 1 1 0;
  min-height: 0;
  min-width: 0;
`;

const StyledNavigationControls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

const INBOX_STORY_LOCATION_TEST_ID = 'inbox-story-location';
const INBOX_STORY_ROUTE_CHANGE_TIMEOUT = 5000;
const INBOX_STORY_RECORD_SHOW_PAGE = (
  <Suspense fallback={null}>
    <RecordShowPage />
  </Suspense>
);
const INBOX_STORY_RECORD_ROUTE_OBJECTS: WorkspaceRouteObject[] = [
  { path: AppPath.RecordIndexPage, element: <RecordIndexPage /> },
  { path: AppPath.RecordIndexSplitViewPage, element: <RecordIndexPage /> },
  { path: AppPath.RecordShowPage, element: INBOX_STORY_RECORD_SHOW_PAGE },
  {
    path: AppPath.RecordShowSplitViewPage,
    element: INBOX_STORY_RECORD_SHOW_PAGE,
  },
];
const INBOX_STORY_VIEW: ViewWithRelations = {
  id: '20202020-0000-4000-8000-0000000000e1',
  name: 'Open',
  presetFilter: ViewPresetFilter.INBOX_OPEN,
  type: ViewType.LIST,
  objectMetadataId: TEST_CHAT_OBJECT_METADATA_ID,
  icon: 'IconInbox',
  position: 0,
  isCompact: false,
  isPrivate: false,
  isActive: true,
  shouldHideEmptyGroups: false,
  viewFields: [],
  viewGroups: [],
  viewFilters: [],
  viewSorts: [],
};

const InboxStoryViewFallbackOrderEffect = () => {
  const aiChatThreadObjectMetadataItem = useAtomStateValue(
    aiChatThreadObjectMetadataItemSelector,
  );

  return isDefined(aiChatThreadObjectMetadataItem) ? (
    <InboxViewFallbackOrderEffect
      objectMetadataItem={aiChatThreadObjectMetadataItem}
    />
  ) : null;
};

const InboxRouteNavigation = () => {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const { openAskAiPage } = useOpenAskAiPageInSidePanel();

  return (
    <StyledNavigationControls>
      <output hidden data-testid={INBOX_STORY_LOCATION_TEST_ID}>
        {pathname}
        {search}
        {hash}
      </output>
      <Button onClick={() => navigate(NEW_CHAT_PATH)}>
        Open new chat route
      </Button>
      <Button onClick={() => navigate(NEW_CHAT_PATH, { replace: true })}>
        Replace new chat route
      </Button>
      <Button
        onClick={() =>
          navigate(
            getAppPath(AppPath.AiChatInbox, { threadId: SECOND_THREAD_ID }),
            { replace: true },
          )
        }
      >
        Open saved chat route
      </Button>
      <Button
        onClick={() =>
          navigate({ search: '?panel=details' }, { replace: true })
        }
      >
        Change search parameters
      </Button>
      <Button onClick={() => navigate(-1)}>Back through history</Button>
      <Button onClick={() => navigate(1)}>Forward through history</Button>
      <Button onClick={() => openAskAiPage()}>Open Ask AI</Button>
    </StyledNavigationControls>
  );
};

const InboxRouteDecorator: Decorator = (Story, { parameters }) => {
  const routes = (
    <Routes>
      <Route path={AppPath.AiChatInbox} element={<Story />} />
      {INBOX_STORY_RECORD_ROUTE_OBJECTS.map(({ path, element }) => (
        <Route key={path} path={path} element={element} />
      ))}
    </Routes>
  );

  return (
    <HelmetProvider>
      <MemoryRouter
        initialEntries={
          parameters.initialEntries ?? [
            getAppPath(AppPath.AiChatInbox, { threadId: null }),
          ]
        }
      >
        <ContextStoreComponentInstanceContext.Provider
          value={{ instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID }}
        >
          <MemoryRouterAppNavigatorProvider>
            <StyledInboxStory>
              <InboxRouteNavigation />
              {parameters.hasInboxRecordRoutes ? (
                <WorkspaceRouteObjectsContext.Provider
                  value={INBOX_STORY_RECORD_ROUTE_OBJECTS}
                >
                  <RouteContextStoreProvider />
                  <InboxStoryViewFallbackOrderEffect />
                  <StyledInboxStoryPanes>
                    <SplitView>{routes}</SplitView>
                  </StyledInboxStoryPanes>
                </WorkspaceRouteObjectsContext.Provider>
              ) : (
                routes
              )}
            </StyledInboxStory>
          </MemoryRouterAppNavigatorProvider>
        </ContextStoreComponentInstanceContext.Provider>
      </MemoryRouter>
    </HelmetProvider>
  );
};

const getThreadRow = ({
  canvasElement,
  title,
}: {
  canvasElement: HTMLElement;
  title: string;
}) => {
  const row = within(canvasElement)
    .getAllByText(title)
    .map((element) => element.closest<HTMLDivElement>('[data-selectable-id]'))
    .find(isDefined);

  assertIsDefinedOrThrow(row);

  return row;
};

const archiveThread = (threadId: string) => {
  const participants = jotaiStore.get(
    aiChatThreadParticipantsState.atom,
  ).rowsByThreadId;
  const participant = participants[threadId];

  assertIsDefinedOrThrow(participant);

  jotaiStore.set(aiChatThreadParticipantsState.atom, {
    isLoaded: true,
    rowsByThreadId: {
      ...participants,
      [threadId]: {
        ...participant,
        archivedAt: THREAD_ARCHIVED_AT,
        updatedAt: THREAD_ARCHIVED_AT,
      },
    },
  });
};

const meta = {
  title: 'Pages/AiChat/AiChatInboxPage',
  component: InboxPage,
  decorators: [
    InboxRouteDecorator,
    ComponentDecorator,
    ChatObjectMetadataDecorator,
    ObjectMetadataItemsDecorator,
    RootDecorator,
    ToastDecorator,
  ],
  beforeEach: () => {
    threadLastActivityAtById.clear();
    initializeNewAiChatStory({ isInboxEnabled: true });
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.RECORD_PAGE);
    jotaiStore.set(inboxSelectedThreadListSourceState.atom, {
      type: 'presetFilter',
      presetFilter: AGENT_CHAT_THREAD_PRESET_FILTER.OPEN,
    });
    jotaiStore.set(
      inboxThreadListFamilyState.atomFamily(
        getInboxThreadListSourceKey(INBOX_RECENT_THREAD_LIST_SOURCE),
      ),
      {
        threadIds: THREADS.map(({ id }) => id),
        hasNextPage: false,
        endCursor: null,
        lastLoadedActivityAt: null,
      },
    );
    jotaiStore.set(aiChatThreadParticipantsState.atom, {
      isLoaded: true,
      rowsByThreadId: Object.fromEntries(
        THREADS.map(({ id }) => [
          id,
          {
            __typename: 'AgentChatThreadParticipant' as const,
            id: `participant-${id}`,
            threadId: id,
            isSubscribed: true,
            lastReadAt: null,
            archivedAt: null,
            snoozedUntil: null,
            lastMentionedAt: null,
            mentionsResolvedAt: null,
            updatedAt: THREAD_ACTIVITY_AT,
          },
        ]),
      ),
    });

    for (const thread of THREADS) {
      jotaiStore.set(recordStoreFamilyState.atomFamily(thread.id), thread);
    }
  },
  parameters: {
    container: { width: 1200, height: 784 },
    msw: {
      handlers: [
        graphql.query('GetAiChatUsage', () =>
          HttpResponse.json({ data: { aiChatUsage: null } }),
        ),
        graphql.query('MyConnectedAccounts', () =>
          HttpResponse.json({ data: { myConnectedAccounts: [] } }),
        ),
        graphql.query('MyMessageChannels', () =>
          HttpResponse.json({ data: { myMessageChannels: [] } }),
        ),
        graphql.query('MyCalendarChannels', () =>
          HttpResponse.json({ data: { myCalendarChannels: [] } }),
        ),
        graphql.query('FindOneInboxThread', ({ variables }) =>
          HttpResponse.json({
            data: {
              inboxThread:
                THREADS.find(({ id }) => id === variables.objectRecordId) ??
                null,
            },
          }),
        ),
        graphql.query<
          { inboxThreads: RecordGqlConnection },
          { orderBy?: RecordGqlOperationOrderBy }
        >('FindManyInboxThreads', ({ variables }) => {
          const objectMetadataItems = jotaiStore.get(
            objectMetadataItemsSelector.atom,
          );
          const objectMetadataItem = objectMetadataItems.find(
            ({ id }) => id === TEST_CHAT_OBJECT_METADATA_ID,
          );

          assertIsDefinedOrThrow(objectMetadataItem);

          const threads = THREADS.map((thread) => ({
            ...thread,
            lastActivityAt:
              threadLastActivityAtById.get(thread.id) ?? thread.lastActivityAt,
          }));
          const isOrderedByLastActivity = (variables.orderBy ?? []).some(
            ({ lastActivityAt }) => lastActivityAt === 'DescNullsLast',
          );

          if (isOrderedByLastActivity) {
            threads.sort((firstThread, secondThread) =>
              (secondThread.lastActivityAt ?? '').localeCompare(
                firstThread.lastActivityAt ?? '',
              ),
            );
          }

          return HttpResponse.json({
            data: {
              inboxThreads: getRecordConnectionFromRecords({
                objectMetadataItems,
                objectMetadataItem,
                records: threads,
              }),
            },
          });
        }),
      ],
    },
  },
} satisfies Meta<typeof InboxPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NewChatClearsSelection: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    const selectThread = async (title: string) => {
      const row = getThreadRow({ canvasElement, title });

      await user.keyboard('{Control>}');
      await user.click(within(row).getByText(title));
      await user.keyboard('{/Control}');
      await expect(
        within(row).getByRole('checkbox', { name: 'Select chat' }),
      ).toBeChecked();
    };

    const expectThreadUnchecked = async (title: string) => {
      const row = getThreadRow({ canvasElement, title });

      await expect(within(row).getByLabelText('Select chat')).not.toBeChecked();
    };

    await canvas.findByText(FIRST_THREAD_TITLE);
    await selectThread(FIRST_THREAD_TITLE);
    await selectThread(SECOND_THREAD_TITLE);
    await expect(canvas.getByText('2 selected')).toBeVisible();

    await user.click(
      canvas.getByRole('button', { name: 'Open new chat route' }),
    );
    await expect(await canvas.findByRole('textbox')).toBeVisible();
    await user.click(canvas.getByRole('button', { name: 'Show inbox' }));
    await expectThreadUnchecked(FIRST_THREAD_TITLE);
    await expectThreadUnchecked(SECOND_THREAD_TITLE);

    await user.click(canvas.getByRole('button', { name: 'Hide inbox' }));
    await user.click(
      canvas.getByRole('button', { name: 'Back through history' }),
    );
    await canvas.findByText(FIRST_THREAD_TITLE);
    await expectThreadUnchecked(FIRST_THREAD_TITLE);
    await expectThreadUnchecked(SECOND_THREAD_TITLE);
    await expect(
      canvas.getByRole('button', { name: 'New chat' }),
    ).toBeVisible();

    await user.click(
      canvas.getByRole('button', { name: 'Forward through history' }),
    );
    await expect(await canvas.findByRole('textbox')).toBeVisible();
    await user.click(canvas.getByRole('button', { name: 'Show inbox' }));
    const firstThreadRow = getThreadRow({
      canvasElement,
      title: FIRST_THREAD_TITLE,
    });

    await selectThread(FIRST_THREAD_TITLE);
    await expect(canvas.getByText('1 chat selected')).toBeVisible();

    await user.click(
      canvas.getByRole('button', { name: 'Replace new chat route' }),
    );
    await expect(await canvas.findByRole('textbox')).toBeVisible();
    await expectThreadUnchecked(FIRST_THREAD_TITLE);
    await expect(
      getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
    ).toBe(firstThreadRow);
  },
};

export const SavedChatNavigationClearsSelection: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    await canvas.findByText(FIRST_THREAD_TITLE);
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.SPLIT_VIEW);
    await user.click(
      within(
        getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
      ).getByText(FIRST_THREAD_TITLE),
    );
    await canvas.findByRole('region', { name: 'Conversation' });

    const firstThreadRow = getThreadRow({
      canvasElement,
      title: FIRST_THREAD_TITLE,
    });
    const secondThreadRow = getThreadRow({
      canvasElement,
      title: SECOND_THREAD_TITLE,
    });

    await user.keyboard('{Control>}');
    await user.click(within(secondThreadRow).getByText(SECOND_THREAD_TITLE));
    await user.keyboard('{/Control}');
    await expect(canvas.getByText('2 chats selected')).toBeVisible();

    await user.click(
      canvas.getByRole('button', { name: 'Change search parameters' }),
    );
    await expect(canvas.getByText('2 chats selected')).toBeVisible();
    await expect(
      within(firstThreadRow).getByLabelText('Select chat'),
    ).toBeChecked();
    await expect(
      within(secondThreadRow).getByLabelText('Select chat'),
    ).toBeChecked();

    await user.click(
      canvas.getByRole('button', { name: 'Open saved chat route' }),
    );
    await expect(
      await canvas.findByRole('region', { name: 'Conversation' }),
    ).toBeVisible();
    await expect(
      canvas.queryByText('2 chats selected'),
    ).not.toBeInTheDocument();
    await expect(canvas.getAllByText(SECOND_THREAD_TITLE)).toHaveLength(2);
    await expect(
      within(firstThreadRow).getByLabelText('Select chat'),
    ).not.toBeChecked();
    await expect(
      within(secondThreadRow).getByLabelText('Select chat'),
    ).not.toBeChecked();
    await expect(
      getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
    ).toBe(firstThreadRow);
    await expect(
      getThreadRow({ canvasElement, title: SECOND_THREAD_TITLE }),
    ).toBe(secondThreadRow);
  },
};

export const CloseConversationPane: Story = {
  beforeEach: () => {
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.SPLIT_VIEW);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    await canvas.findByText(FIRST_THREAD_TITLE);

    const list = canvas.getByRole('region', { name: 'Conversation list' });
    const fullListWidth = list.getBoundingClientRect().width;
    const firstThreadRow = getThreadRow({
      canvasElement,
      title: FIRST_THREAD_TITLE,
    });

    await expect(
      canvas.queryByRole('region', { name: 'Conversation' }),
    ).not.toBeInTheDocument();
    await expect(
      canvas.getByRole('button', { name: 'Command Menu' }),
    ).toBeVisible();

    await user.click(within(firstThreadRow).getByText(FIRST_THREAD_TITLE));
    await canvas.findByRole('region', { name: 'Conversation' });
    await waitFor(() =>
      expect(list.getBoundingClientRect().width).toBeCloseTo(
        INBOX_LIST_PANE_WIDTH,
        0,
      ),
    );

    const splitListWidth = list.getBoundingClientRect().width;
    const conversation = canvas.getByRole('region', { name: 'Conversation' });
    const shouldReduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    await user.click(canvas.getByRole('button', { name: 'Close' }));
    await expect(
      canvas.queryByRole('region', { name: 'Conversation' }),
    ).not.toBeInTheDocument();

    if (!shouldReduceMotion && !MotionGlobalConfig.skipAnimations) {
      await expect(conversation).toBeInTheDocument();
      await expect(conversation).toHaveAttribute('aria-hidden', 'true');
      await waitFor(() => {
        const closingListWidth = list.getBoundingClientRect().width;

        expect(closingListWidth).toBeGreaterThan(splitListWidth);
        expect(closingListWidth).toBeLessThan(fullListWidth);
      });
    }

    await waitFor(() => {
      expect(conversation).not.toBeInTheDocument();
      expect(list.getBoundingClientRect().width).toBeCloseTo(fullListWidth, 0);
    });
    await expect(
      getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
    ).toBe(firstThreadRow);
    await expect(jotaiStore.get(inboxLayoutState.atom)).toBe(
      INBOX_LAYOUT.SPLIT_VIEW,
    );
    await expect(
      canvas.getByRole('button', { name: 'Command Menu' }),
    ).toBeVisible();

    await user.keyboard('{ArrowDown}');
    await canvas.findByRole('region', { name: 'Conversation' });
    await expect(canvas.getAllByText(SECOND_THREAD_TITLE)).toHaveLength(2);
    await waitFor(() =>
      expect(list.getBoundingClientRect().width).toBeCloseTo(splitListWidth, 0),
    );

    const reopenedConversation = canvas.getByRole('region', {
      name: 'Conversation',
    });

    jotaiStore.set(isSidePanelOpenedState.atom, true);
    await user.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(reopenedConversation).not.toBeInTheDocument();
      expect(list.getBoundingClientRect().width).toBeCloseTo(fullListWidth, 0);
    });
    await expect(jotaiStore.get(isSidePanelOpenedState.atom)).toBe(true);
  },
};

export const AskAiAfterClosingConversation: Story = {
  beforeEach: () => {
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.SPLIT_VIEW);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    await canvas.findByText(FIRST_THREAD_TITLE);
    await user.click(
      within(
        getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
      ).getByText(FIRST_THREAD_TITLE),
    );
    await canvas.findByRole('region', { name: 'Conversation' });

    const conversation = canvas.getByRole('region', { name: 'Conversation' });

    await user.click(canvas.getByRole('button', { name: 'Close' }));
    await user.click(canvas.getByRole('button', { name: 'Open Ask AI' }));
    await expect(conversation).not.toBeInTheDocument();
    await expect(
      jotaiStore.get(sidePanelNavigationStackState.atom).at(-1)?.page,
    ).toBe(SidePanelPages.AskAI);
  },
};

export const ClosedConversationHistory: Story = {
  beforeEach: () => {
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.SPLIT_VIEW);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    await canvas.findByText(FIRST_THREAD_TITLE);
    await user.click(
      within(
        getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
      ).getByText(FIRST_THREAD_TITLE),
    );
    await canvas.findByRole('region', { name: 'Conversation' });
    await user.click(canvas.getByRole('button', { name: 'Close' }));
    archiveThread(FIRST_THREAD_ID);

    await waitFor(() =>
      expect(canvas.queryByText(FIRST_THREAD_TITLE)).not.toBeInTheDocument(),
    );
    await expect(
      canvas.queryByRole('region', { name: 'Conversation' }),
    ).not.toBeInTheDocument();

    await user.click(
      canvas.getByRole('button', { name: 'Back through history' }),
    );
    await canvas.findByRole('region', { name: 'Conversation' });
    await expect(canvas.getByText(FIRST_THREAD_TITLE)).toBeVisible();
    await expect(canvas.getAllByText(SECOND_THREAD_TITLE)).toHaveLength(1);

    await user.click(
      canvas.getByRole('button', { name: 'Forward through history' }),
    );
    await expect(
      canvas.queryByRole('region', { name: 'Conversation' }),
    ).not.toBeInTheDocument();
    await waitFor(() =>
      expect(canvas.queryByText(FIRST_THREAD_TITLE)).not.toBeInTheDocument(),
    );
    await expect(canvas.getByText(SECOND_THREAD_TITLE)).toBeVisible();
  },
};

export const TriageAfterReopeningConversation: Story = {
  beforeEach: () => {
    jotaiStore.set(inboxLayoutState.atom, INBOX_LAYOUT.SPLIT_VIEW);
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();

    await canvas.findByText(FIRST_THREAD_TITLE);
    await user.click(
      within(
        getThreadRow({ canvasElement, title: FIRST_THREAD_TITLE }),
      ).getByText(FIRST_THREAD_TITLE),
    );
    await canvas.findByRole('region', { name: 'Conversation' });
    await user.click(canvas.getByRole('button', { name: 'Close' }));
    await user.click(
      within(
        getThreadRow({ canvasElement, title: SECOND_THREAD_TITLE }),
      ).getByText(SECOND_THREAD_TITLE),
    );
    await canvas.findByRole('region', { name: 'Conversation' });
    archiveThread(SECOND_THREAD_ID);

    await waitFor(() => {
      expect(canvas.queryAllByText(SECOND_THREAD_TITLE)).toHaveLength(0);
      expect(canvas.getAllByText(FIRST_THREAD_TITLE)).toHaveLength(2);
    });
    await expect(
      canvas.getByRole('region', { name: 'Conversation' }),
    ).toBeVisible();
  },
};

export const ThreadRecordRouteWithInboxViews: Story = {
  parameters: {
    hasInboxRecordRoutes: true,
    initialEntries: [
      `/object/agentChatThread/${FIRST_THREAD_ID}?panel=details#message`,
      getAppPath(AppPath.AiChatInbox, { threadId: null }),
    ],
  },
  beforeEach: () => {
    jotaiStore.set(lastVisitedViewPerObjectMetadataItemState.atom, null);
    jotaiStore.set(
      splitViewHiddenPaneFamilyState.atomFamily(TEST_CHAT_OBJECT_METADATA_ID),
      null,
    );
    jotaiStore.set(currentWorkspaceState.atom, {
      ...mockCurrentWorkspace,
      featureFlags: [
        ...mockCurrentWorkspace.featureFlags,
        { key: FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED, value: true },
        { key: FeatureFlagKey.IS_INBOX_VIEWS_ENABLED, value: true },
      ],
    });
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const user = userEvent.setup();
    const routeChangeOptions = { timeout: INBOX_STORY_ROUTE_CHANGE_TIMEOUT };
    const location = await canvas.findByTestId(
      INBOX_STORY_LOCATION_TEST_ID,
      {},
      routeChangeOptions,
    );
    const firstThreadPath = `/objects/inboxThreads/split/object/inboxThread/${FIRST_THREAD_ID}`;
    const secondThreadPath = `/objects/inboxThreads/split/object/inboxThread/${SECOND_THREAD_ID}`;

    setTestViewsInMetadataStore(jotaiStore, [INBOX_STORY_VIEW]);
    threadLastActivityAtById.set(SECOND_THREAD_ID, THREAD_NEW_ACTIVITY_AT);
    setTestObjectMetadataItemsInMetadataStore(
      jotaiStore,
      jotaiStore
        .get(objectMetadataItemsSelector.atom)
        .map((objectMetadataItem) =>
          objectMetadataItem.id === TEST_CHAT_OBJECT_METADATA_ID
            ? {
                ...objectMetadataItem,
                openRecordIn: ObjectOpenRecordIn.SPLIT_VIEW,
              }
            : objectMetadataItem,
        ),
    );

    await waitFor(
      () => expect(location).toHaveTextContent('/objects/inboxThreads'),
      routeChangeOptions,
    );

    await user.click(
      canvas.getByRole('button', { name: 'Back through history' }),
    );
    await waitFor(
      () =>
        expect(location).toHaveTextContent(
          `${firstThreadPath}?panel=details#message`,
        ),
      routeChangeOptions,
    );

    await user.click(
      canvas.getByRole('button', { name: 'Open saved chat route' }),
    );
    await waitFor(
      () => expect(location).toHaveTextContent(secondThreadPath),
      routeChangeOptions,
    );

    const firstThreadListItem = await canvas.findByText(
      FIRST_THREAD_TITLE,
      {},
      routeChangeOptions,
    );

    await expect(firstThreadListItem).toBeVisible();
    await expect(canvas.getByText(': Open')).toBeVisible();
    await expect(
      canvas.queryByTestId('remove-icon-view-preset-filter-INBOX_OPEN'),
    ).not.toBeInTheDocument();
    await expect(
      canvas
        .getAllByRole('button', { name: 'Open record' })
        .map(({ textContent }) => textContent),
    ).toEqual([
      expect.stringContaining(SECOND_THREAD_TITLE),
      expect.stringContaining(FIRST_THREAD_TITLE),
    ]);

    await user.click(firstThreadListItem);
    await waitFor(
      () => expect(location).toHaveTextContent(firstThreadPath),
      routeChangeOptions,
    );

    await user.click(
      await canvas.findByRole(
        'button',
        { name: 'Hide list' },
        routeChangeOptions,
      ),
    );
    await waitFor(() =>
      expect(canvas.getByText(SECOND_THREAD_TITLE)).not.toBeVisible(),
    );

    await user.click(canvas.getByRole('button', { name: 'Show list' }));
    await waitFor(() =>
      expect(canvas.getByText(SECOND_THREAD_TITLE)).toBeVisible(),
    );

    await user.click(
      canvas.getByRole('button', { name: 'Back through history' }),
    );
    await waitFor(
      () => expect(location).toHaveTextContent(secondThreadPath),
      routeChangeOptions,
    );

    await user.click(
      canvas.getByRole('button', { name: 'Forward through history' }),
    );
    await waitFor(
      () => expect(location).toHaveTextContent(firstThreadPath),
      routeChangeOptions,
    );

    const threadPaneCloseButton = (
      await canvas.findAllByRole(
        'button',
        { name: 'Close' },
        routeChangeOptions,
      )
    ).at(-1);

    assertIsDefinedOrThrow(threadPaneCloseButton);

    await user.click(threadPaneCloseButton);
    await waitFor(
      () =>
        expect(location).toHaveTextContent(/^\/objects\/inboxThreads(\?|$)/),
      routeChangeOptions,
    );
  },
};
