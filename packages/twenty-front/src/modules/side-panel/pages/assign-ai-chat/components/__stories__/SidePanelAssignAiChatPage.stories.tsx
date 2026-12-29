import { type Meta, type StoryObj } from '@storybook/react-vite';
import {
  graphql,
  HttpResponse,
  type GraphQLQuery,
  type GraphQLResponseBody,
} from 'msw';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ComponentDecorator } from 'twenty-ui/testing';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { SidePanelAssignAiChatPage } from '@/side-panel/pages/assign-ai-chat/components/SidePanelAssignAiChatPage';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { type AssignInboxThreadsMutationVariables } from '~/generated-metadata/graphql';
import { ToastStoryContainer } from '~/testing/components/ToastStoryContainer';
import { ChatObjectMetadataDecorator } from '~/testing/decorators/ChatObjectMetadataDecorator';
import { MemoryRouterDecorator } from '~/testing/decorators/MemoryRouterDecorator';
import { ObjectMetadataItemsDecorator } from '~/testing/decorators/ObjectMetadataItemsDecorator';
import { ToastDecorator } from '~/testing/decorators/ToastDecorator';
import { mockedWorkspaceMemberData } from '~/testing/mock-data/users';
import { mockedApolloClient } from '~/testing/mockedApolloClient';
import { mockedApolloCoreClient } from '~/testing/mockedApolloCoreClient';

const CONTEXT_STORE_INSTANCE_ID = 'assign-ai-chat-story-context-store';
const EXCLUDED_THREAD_ID = '20202020-0000-4000-8000-00000000ffff';
const SECOND_PAGE_THREAD_COUNT = 5;
const SECOND_PAGE_CURSOR = 'second-page';
const SKIPPED_THREAD_COUNT_ON_FIRST_PAGE = 1;
const SKIPPED_THREAD_COUNT_ON_SECOND_PAGE = 2;

const buildThreadId = (index: number) =>
  `20202020-0000-4000-8000-${String(index).padStart(12, '0')}`;

const FIRST_PAGE_THREAD_IDS = Array.from(
  { length: DEFAULT_MUTATION_BATCH_SIZE },
  (_, index) => buildThreadId(index),
);
const SECOND_PAGE_THREAD_IDS = Array.from(
  { length: SECOND_PAGE_THREAD_COUNT },
  (_, index) => buildThreadId(DEFAULT_MUTATION_BATCH_SIZE + index),
);

type FindInboxThreadsVariables = {
  filter?: RecordGqlOperationFilter;
  lastCursor?: string;
};

const findInboxThreads = fn();
const assignInboxThreads = fn();

const getInboxThreadsPageResponse = ({
  threadIds,
  nextPageCursor,
}: {
  threadIds: string[];
  nextPageCursor?: string;
}) =>
  HttpResponse.json<GraphQLResponseBody<GraphQLQuery>>({
    data: {
      inboxThreads: {
        __typename: 'InboxThreadConnection',
        edges: threadIds.map((threadId) => ({
          __typename: 'InboxThreadEdge',
          node: { __typename: 'InboxThread', id: threadId },
          cursor: threadId,
        })),
        pageInfo: {
          __typename: 'PageInfo',
          hasNextPage: isDefined(nextPageCursor),
          hasPreviousPage: false,
          startCursor: threadIds.at(0) ?? null,
          endCursor: nextPageCursor ?? threadIds.at(-1) ?? null,
        },
        totalCount:
          FIRST_PAGE_THREAD_IDS.length + SECOND_PAGE_THREAD_IDS.length,
      },
    },
  });

const meta = {
  title: 'Modules/SidePanel/AssignAiChat',
  component: SidePanelAssignAiChatPage,
  decorators: [
    (Story) => (
      <ToastStoryContainer>
        <SidePanelPageComponentInstanceContext.Provider
          value={{ instanceId: CONTEXT_STORE_INSTANCE_ID }}
        >
          <Story />
        </SidePanelPageComponentInstanceContext.Provider>
      </ToastStoryContainer>
    ),
    MemoryRouterDecorator,
    ComponentDecorator,
    ChatObjectMetadataDecorator,
    ObjectMetadataItemsDecorator,
    ToastDecorator,
  ],
  parameters: {
    msw: {
      handlers: [
        graphql.query<GraphQLQuery, FindInboxThreadsVariables>(
          'FindManyInboxThreads',
          ({ variables }) => {
            findInboxThreads(variables);

            return isDefined(variables.lastCursor)
              ? getInboxThreadsPageResponse({
                  threadIds: SECOND_PAGE_THREAD_IDS,
                })
              : getInboxThreadsPageResponse({
                  threadIds: FIRST_PAGE_THREAD_IDS,
                  nextPageCursor: SECOND_PAGE_CURSOR,
                });
          },
        ),
        graphql.mutation<GraphQLQuery, AssignInboxThreadsMutationVariables>(
          'AssignInboxThreads',
          ({ variables }) => {
            assignInboxThreads(variables);

            return HttpResponse.json<GraphQLResponseBody<GraphQLQuery>>({
              data: {
                assignAgentChatThreads:
                  variables.threadIds.length === DEFAULT_MUTATION_BATCH_SIZE
                    ? SKIPPED_THREAD_COUNT_ON_FIRST_PAGE
                    : SKIPPED_THREAD_COUNT_ON_SECOND_PAGE,
              },
            });
          },
        ),
      ],
    },
  },
  beforeEach: async () => {
    await Promise.all([
      mockedApolloClient.clearStore(),
      mockedApolloCoreClient.clearStore(),
    ]);
    findInboxThreads.mockClear();
    assignInboxThreads.mockClear();
    jotaiStore.set(currentWorkspaceMembersState.atom, [
      mockedWorkspaceMemberData,
    ]);
    jotaiStore.set(
      contextStoreTargetedRecordsRuleComponentState.atomFamily({
        instanceId: CONTEXT_STORE_INSTANCE_ID,
      }),
      { mode: 'exclusion', excludedRecordIds: [EXCLUDED_THREAD_ID] },
    );
  },
} satisfies Meta<typeof SidePanelAssignAiChatPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AssignsEveryThreadOfTheView: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(await canvas.findByText('Charles Test'));

    await waitFor(() => expect(assignInboxThreads).toHaveBeenCalledTimes(2));
    await expect(assignInboxThreads).toHaveBeenNthCalledWith(1, {
      threadIds: FIRST_PAGE_THREAD_IDS,
      assigneeWorkspaceMemberId: mockedWorkspaceMemberData.id,
    });
    await expect(assignInboxThreads).toHaveBeenNthCalledWith(2, {
      threadIds: SECOND_PAGE_THREAD_IDS,
      assigneeWorkspaceMemberId: mockedWorkspaceMemberData.id,
    });
    await expect(findInboxThreads.mock.calls[0][0].filter.and).toContainEqual({
      not: { id: { in: [EXCLUDED_THREAD_ID] } },
    });
    await expect(
      await body.findByText('3 chats could not be assigned'),
    ).toBeVisible();
  },
};
