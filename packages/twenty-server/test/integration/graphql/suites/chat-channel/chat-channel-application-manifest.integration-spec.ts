import { parse } from 'graphql';
import {
  type InboxChannelManifest,
  type SendInboxMessageInput,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';
import { v4 as uuidv4 } from 'uuid';

import { findApplicationRoleIds } from 'test/integration/metadata/suites/application-grant-role/utils/find-application-role-ids.util';
import { buildBaseManifest } from 'test/integration/metadata/suites/application/utils/build-base-manifest.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import { setupApplicationForSync } from 'test/integration/metadata/suites/application/utils/setup-application-for-sync.util';
import { syncApplication } from 'test/integration/metadata/suites/application/utils/sync-application.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  CREATE_CHANNEL,
  DELETE_CHANNEL,
  UPDATE_CHANNEL,
  waitForChatAccessRuleSync,
} from 'test/integration/graphql/suites/chat-channel/utils/chat-channel-test.util';
import { readInboxChannelRolePairs } from 'test/integration/graphql/suites/chat-channel/utils/read-inbox-channel-role-pairs.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { STANDARD_INBOX_CHANNEL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-inbox-channel.constant';

const SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const APPLICATION_UNIVERSAL_IDENTIFIER = uuidv4();
const ROLE_UNIVERSAL_IDENTIFIER = uuidv4();
const CHANNEL_UNIVERSAL_IDENTIFIER = uuidv4();
const CHANNEL_NAME = `Factory ${APPLICATION_UNIVERSAL_IDENTIFIER}`;

const SEND_INBOX_MESSAGE = parse(
  `mutation SendInboxMessage($input: SendInboxMessageInput!) { sendInboxMessage(input: $input) { threadId } }`,
);

const buildChannel = (
  overrides: Partial<InboxChannelManifest> = {},
): InboxChannelManifest => ({
  universalIdentifier: CHANNEL_UNIVERSAL_IDENTIFIER,
  name: CHANNEL_NAME,
  icon: 'IconBuildingFactory2',
  roleUniversalIdentifiers: [ROLE_UNIVERSAL_IDENTIFIER],
  ...overrides,
});

const buildManifest = (inboxChannels: InboxChannelManifest[]) => {
  const baseManifest = buildBaseManifest({
    appId: APPLICATION_UNIVERSAL_IDENTIFIER,
    roleId: ROLE_UNIVERSAL_IDENTIFIER,
  });

  return {
    ...baseManifest,
    application: {
      ...baseManifest.application,
      displayName: `Inbox Channel Manifest App ${APPLICATION_UNIVERSAL_IDENTIFIER}`,
    },
    roles: [
      {
        universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
        label: `Factory role ${APPLICATION_UNIVERSAL_IDENTIFIER}`,
        description: 'Posts to the Factory channel',
        permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      },
    ],
    inboxChannels,
  };
};

const readChannel = async (): Promise<
  | { id: string; name: string; applicationUniversalIdentifier: string }
  | undefined
> =>
  (
    await global.testDataSource.query(
      `SELECT channel.id, channel.name, app."universalIdentifier" AS "applicationUniversalIdentifier"
       FROM core."inboxChannel" channel
       JOIN core."application" app ON app.id = channel."applicationId"
       WHERE channel."universalIdentifier" = $1 AND channel."workspaceId" = $2`,
      [CHANNEL_UNIVERSAL_IDENTIFIER, SEED_APPLE_WORKSPACE_ID],
    )
  )[0];

const readChannelRoleIds = async (channelId: string): Promise<string[]> =>
  (
    await global.testDataSource.query(
      `SELECT "roleId" FROM core."inboxChannelRole" WHERE "channelId" = $1 ORDER BY "roleId"`,
      [channelId],
    )
  ).map(({ roleId }: { roleId: string }) => roleId);

const readThreadChannelId = async (threadId: string): Promise<string> =>
  (
    await global.testDataSource.query(
      `SELECT "channelId" FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
      [threadId],
    )
  )[0].channelId;

const findGeneralChannelId = async (): Promise<string> =>
  (
    await global.testDataSource.query(
      `SELECT id FROM core."inboxChannel" WHERE "universalIdentifier" = $1 AND "workspaceId" = $2`,
      [
        STANDARD_INBOX_CHANNEL.general.universalIdentifier,
        SEED_APPLE_WORKSPACE_ID,
      ],
    )
  )[0].id;

describe('Inbox channels declared in an application manifest', () => {
  const threadIds: string[] = [];
  const spies: jest.SpyInstance[] = [];
  let applicationId: string;
  let applicationToken: string;
  let requestedRoleId: string;
  let grantRoleId: string;

  const sendInboxMessage = (input: Partial<SendInboxMessageInput>) =>
    makeMetadataApiRequest(
      {
        query: SEND_INBOX_MESSAGE,
        variables: {
          input: {
            threadKey: `factory-${uuidv4()}`,
            idempotencyKey: 'first',
            title: 'Pull request ready for review',
            text: 'twentyhq/twenty#1 is ready for review.',
            ...input,
          },
        },
      },
      applicationToken,
    );

  beforeAll(async () => {
    await setupApplicationForSync({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      name: 'Inbox Channel Manifest App',
      description: 'App declaring an inbox channel',
      sourcePath: 'test-inbox-channel-manifest',
    });

    const aiModelRegistryService =
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      );

    spies.push(
      jest
        .spyOn(aiModelRegistryService, 'getAvailableModels')
        .mockReturnValue([{ modelId: 'test-model' }] as never),
      jest
        .spyOn(aiModelRegistryService, 'validateModelAvailabilityOrThrow')
        .mockReturnValue(undefined as never),
      jest
        .spyOn(
          global.app.get<MessageQueueService>(
            getQueueToken(MessageQueue.aiStreamQueue),
          ),
          'add',
        )
        .mockResolvedValue(undefined as never),
    );
  }, 60_000);

  afterAll(async () => {
    spies.forEach((spy) => spy.mockRestore());

    // A channel thread nobody joined is not editable by members, so it is removed directly
    await global.testDataSource.query(
      `DELETE FROM ${SCHEMA}."inboxThread" WHERE id = ANY($1)`,
      [threadIds],
    );

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });
  }, 120_000);

  afterEach(async () => {
    const { inboxChannelRoles, rolePermissionFlags } =
      await readInboxChannelRolePairs();

    expect(rolePermissionFlags).toEqual(inboxChannelRoles);
  });

  it('creates the channel and opens it to the application role and its grant', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifest([buildChannel()]),
    });

    expect(errors).toBeUndefined();

    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);
    expect(channel).toMatchObject({
      name: CHANNEL_NAME,
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    });

    const [{ id }] = await global.testDataSource.query(
      `SELECT id FROM core."application" WHERE "universalIdentifier" = $1`,
      [APPLICATION_UNIVERSAL_IDENTIFIER],
    );

    applicationId = id;

    const roleIds = await findApplicationRoleIds({ input: { id } });

    assertIsDefinedOrThrow(roleIds.requestedRoleId);
    assertIsDefinedOrThrow(roleIds.grantRoleId);
    requestedRoleId = roleIds.requestedRoleId;
    grantRoleId = roleIds.grantRoleId;

    expect(await readChannelRoleIds(channel.id)).toEqual(
      [requestedRoleId, grantRoleId].sort(),
    );

    jest.useRealTimers();
    applicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId,
      })
    ).applicationAccessToken.token;
  }, 60_000);

  it('files a message sent to the channel without naming members', async () => {
    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);

    const response = await sendInboxMessage({
      inboxChannelUniversalIdentifier: CHANNEL_UNIVERSAL_IDENTIFIER,
    });

    expect(response.body.errors).toBeUndefined();

    const threadId = response.body.data.sendInboxMessage.threadId;

    threadIds.push(threadId);
    expect(await readThreadChannelId(threadId)).toBe(channel.id);
  });

  it('assigns a channel conversation to the member it names, without listing members', async () => {
    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);

    const response = await sendInboxMessage({
      inboxChannelUniversalIdentifier: CHANNEL_UNIVERSAL_IDENTIFIER,
      assigneeWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    });

    expect(response.body.errors).toBeUndefined();

    const threadId = response.body.data.sendInboxMessage.threadId;

    threadIds.push(threadId);
    expect(
      await global.testDataSource.query(
        `SELECT "channelId", "assigneeId" FROM ${SCHEMA}."inboxThread" WHERE id = $1`,
        [threadId],
      ),
    ).toEqual([
      {
        channelId: channel.id,
        assigneeId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      },
    ]);
    expect(
      await global.testDataSource.query(
        `SELECT "isSubscribed" FROM ${SCHEMA}."inboxThreadParticipant"
         WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
        [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
      ),
    ).toEqual([{ isSubscribed: true }]);
  });

  it('refuses a message naming neither members nor a channel', async () => {
    const response = await sendInboxMessage({});

    expect(response.body.errors?.[0]?.message).toBeDefined();
  });

  it('refuses an unknown channel', async () => {
    const response = await sendInboxMessage({
      inboxChannelUniversalIdentifier: uuidv4(),
    });

    expect(response.body.errors?.[0]?.extensions?.subCode).toBe(
      AiExceptionCode.CHAT_CHANNEL_NOT_FOUND,
    );
  });

  it('refuses a channel the application has no role on', async () => {
    const createResponse = await makeMetadataApiRequest({
      query: CREATE_CHANNEL,
      variables: {
        input: {
          name: `Closed ${APPLICATION_UNIVERSAL_IDENTIFIER}`,
          roleIds: [],
        },
      },
    });
    const closedChannelId = createResponse.body.data.createAgentChatChannel.id;

    try {
      const [{ universalIdentifier }] = await global.testDataSource.query(
        `SELECT "universalIdentifier" FROM core."inboxChannel" WHERE id = $1`,
        [closedChannelId],
      );

      const response = await sendInboxMessage({
        inboxChannelUniversalIdentifier: universalIdentifier,
      });

      expect(response.body.errors?.[0]?.extensions?.subCode).toBe(
        AiExceptionCode.CHAT_CHANNEL_NOT_FOUND,
      );
    } finally {
      await makeMetadataApiRequest({
        query: DELETE_CHANNEL,
        variables: { channelId: closedChannelId },
      });
    }
  });

  it('keeps the workspace name and the grant when the workspace edits the channel', async () => {
    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);

    const renamedChannelName = `Renamed ${CHANNEL_NAME}`;
    const updateResponse = await makeMetadataApiRequest({
      query: UPDATE_CHANNEL,
      variables: {
        channelId: channel.id,
        input: { name: renamedChannelName, roleIds: [] },
      },
    });

    expect(updateResponse.body.errors).toBeUndefined();
    expect(await readChannelRoleIds(channel.id)).toEqual(
      [requestedRoleId, grantRoleId].sort(),
    );

    const { errors } = await syncApplication({
      manifest: buildManifest([buildChannel({ name: 'Factory v2' })]),
    });

    expect(errors).toBeUndefined();
    expect((await readChannel())?.name).toBe(renamedChannelName);
  }, 60_000);

  it('refuses to delete the channel outside the application', async () => {
    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);

    const response = await makeMetadataApiRequest({
      query: DELETE_CHANNEL,
      variables: { channelId: channel.id },
    });

    expect(response.body.errors?.[0]?.extensions?.subCode).toBe(
      AiExceptionCode.CHAT_CHANNEL_IS_FROM_APPLICATION,
    );
  });

  it('rejects a channel opened to a role the application does not ship', async () => {
    const { errors } = await syncApplication({
      manifest: buildManifest([
        buildChannel({ roleUniversalIdentifiers: [uuidv4()] }),
      ]),
      expectToFail: true,
    });

    expect(errors?.[0]?.message).toBeDefined();
  }, 60_000);

  it('deletes the channel removed from the manifest and moves its conversations to General', async () => {
    const channel = await readChannel();

    assertIsDefinedOrThrow(channel);

    const { errors } = await syncApplication({
      manifest: buildManifest([]),
      inferDeletionFromMissingEntities: true,
    });

    expect(errors).toBeUndefined();
    expect(await readChannel()).toBeUndefined();
    expect(await readChannelRoleIds(channel.id)).toEqual([]);

    const generalChannelId = await findGeneralChannelId();

    await waitForChatAccessRuleSync();

    expect(await Promise.all(threadIds.map(readThreadChannelId))).toEqual(
      threadIds.map(() => generalChannelId),
    );

    expect(
      await global.testDataSource.query(
        `SELECT id FROM core."viewFilter" WHERE "workspaceId" = $1 AND value::text LIKE $2`,
        [SEED_APPLE_WORKSPACE_ID, `%${channel.id}%`],
      ),
    ).toEqual([]);
  }, 60_000);
});
