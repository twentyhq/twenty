import { randomUUID } from 'node:crypto';

import { MockLanguageModelV4 } from 'ai/test';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type AiBillingService } from 'src/engine/metadata-modules/ai/ai-billing/services/ai-billing.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { AI_SDK_OPENAI } from 'src/engine/metadata-modules/ai/ai-models/constants/ai-sdk-package.constant';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const THREAD_GQL_FIELDS =
  'id title avatar { iconName iconColor emoji backgroundColor files { fileId } }';

const titleAndAvatarModel = new MockLanguageModelV4({
  doGenerate: {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          title: 'Product launch plan',
          avatarGlyph: 'rocket',
          avatarColor: 'blue',
        }),
      },
    ],
    finishReason: { unified: 'stop', raw: undefined },
    usage: {
      inputTokens: {
        total: 10,
        noCache: 10,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: { total: 5, text: 5, reasoning: undefined },
    },
    warnings: [],
  },
});

describe('Inbox thread avatar generated with its title', () => {
  const threadIds: string[] = [];
  const spies: jest.SpyInstance[] = [];

  const createUntitledThread = async (): Promise<string> => {
    const threadId = randomUUID();

    await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
    ).createThread({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
    });
    threadIds.push(threadId);

    return threadId;
  };

  const generateTitle = (threadId: string) =>
    getAppProviderByClassName<InboxService>(
      'InboxService',
    ).generateTitleIfNeeded({
      threadId,
      messageContent: 'Help me plan the product launch',
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
    });

  const readThread = async (threadId: string) => {
    const response = await makeGraphqlApiRequest(
      findOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: THREAD_GQL_FIELDS,
        filter: { id: { eq: threadId } },
      }),
    );

    return response.body.data.inboxThread;
  };

  beforeAll(() => {
    jest.useRealTimers();

    spies.push(
      jest
        .spyOn(
          getAppProviderByClassName<AiModelRegistryService>(
            'AiModelRegistryService',
          ),
          'findDefaultModelForTier',
        )
        .mockReturnValue({
          modelId: 'test-model',
          sdkPackage: AI_SDK_OPENAI,
          model: titleAndAvatarModel,
        }),
      jest
        .spyOn(
          getAppProviderByClassName<AiBillingService>('AiBillingService'),
          'calculateAndBillUsage',
        )
        .mockResolvedValue(undefined),
    );
  });

  afterAll(async () => {
    spies.forEach((spy) => spy.mockRestore());

    for (const threadId of threadIds) {
      await destroyInboxThread({ threadId });
    }
  });

  it('gives an untitled thread the generated title and avatar', async () => {
    const threadId = await createUntitledThread();

    await generateTitle(threadId);

    expect(await readThread(threadId)).toEqual({
      id: threadId,
      title: 'Product launch plan',
      avatar: {
        iconName: 'IconRocket',
        iconColor: 'blue',
        emoji: null,
        backgroundColor: 'blue',
        files: null,
      },
    });
  });

  it('keeps an avatar the thread already has', async () => {
    const threadId = await createUntitledThread();

    await makeGraphqlApiRequest(
      updateOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: THREAD_GQL_FIELDS,
        recordId: threadId,
        data: { avatar: { emoji: '🎯', backgroundColor: 'red' } },
      }),
    );

    await generateTitle(threadId);

    expect(await readThread(threadId)).toEqual({
      id: threadId,
      title: 'Product launch plan',
      avatar: {
        iconName: null,
        iconColor: null,
        emoji: '🎯',
        backgroundColor: 'red',
        files: null,
      },
    });
  });
});
