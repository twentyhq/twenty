import { randomUUID } from 'node:crypto';

import {
  ConnectedAccountProvider,
  MessageChannelContactAutoCreationPolicy,
} from 'twenty-shared/types';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type EmailAliasManagerService } from 'src/modules/connected-account/email-alias-manager/services/email-alias-manager.service';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { gmailMessage } from 'test/integration/google/mocks/gmail-message.util';
import { setupGoogleMock } from 'test/integration/google/mocks/setup-google-mock.util';
import { connectMessagingAccount } from 'test/integration/utils/connect-messaging-account.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';
import { runMessageChannelSync } from 'test/integration/utils/run-message-channel-sync.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';

const HANDLE = `jane-${randomUUID()}@personal.test`;
const ALIAS = `jane-alias-${randomUUID()}@acme.test`;
const EXTERNAL_HANDLE = `external-${randomUUID()}@customer.test`;
const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const findParticipantWorkspaceMemberIds = async (handle: string) =>
  (
    await findRecordNodesByFilter<{ workspaceMemberId: string | null }>(
      'messageParticipant',
      'messageParticipants',
      'workspaceMemberId',
      { handle: { eq: handle } },
    )
  ).map(({ workspaceMemberId }) => workspaceMemberId);

describe('Participant matching with the handles of a member connected account (integration)', () => {
  const google = setupGoogleMock({
    handle: HANDLE,
    inbox: [gmailMessage({ from: ALIAS, to: EXTERNAL_HANDLE })],
  });

  const pending = 'pending@acme.test';
  const delegated = 'delegated@acme.test';
  const verifiedAlias = {
    sendAsEmail: ALIAS,
    verificationStatus: 'accepted',
    treatAsAlias: true,
  };
  let isChannelCleanedUp = false;
  const fixtures: { objectName: string; id: string }[] = [];
  const messageChannelMessageAssociationId = randomUUID();
  let channel: Awaited<ReturnType<typeof connectMessagingAccount>>;

  const create = async ({
    objectName,
    data,
  }: {
    objectName: string;
    data: object;
  }) => {
    const id = randomUUID();
    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: objectName,
        gqlFields: 'id',
        data: { id, ...data },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    fixtures.push({ objectName, id });

    return id;
  };

  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();

    const messageThreadId = await create({
      objectName: 'messageThread',
      data: {},
    });
    const messageId = await create({
      objectName: 'message',
      data: {
        messageThreadId,
        subject: 'Sent from an alias before the account was connected',
        receivedAt: '2026-01-01T12:00:00.000Z',
      },
    });

    await globalThis.testDataSource.query(
      `INSERT INTO ${WORKSPACE_SCHEMA}."messageChannelMessageAssociation" ("id", "messageId", "messageChannelId") VALUES ($1, $2, $3)`,
      [
        messageChannelMessageAssociationId,
        messageId,
        MESSAGE_CHANNEL_DATA_SEED_IDS.TIM,
      ],
    );
    await create({
      objectName: 'messageParticipant',
      data: {
        messageId,
        handle: ALIAS,
        role: 'FROM',
      },
    });

    google.serveSendAs([
      verifiedAlias,
      {
        sendAsEmail: pending,
        verificationStatus: 'pending',
        treatAsAlias: true,
      },
      {
        sendAsEmail: delegated,
        verificationStatus: 'accepted',
        treatAsAlias: false,
      },
    ]);
    channel = await connectMessagingAccount({
      provider: ConnectedAccountProvider.GOOGLE,
      handle: HANDLE,
    });

    await getCoreRepository<MessageChannelEntity>(MessageChannelEntity).update(
      { id: channel.channelId },
      {
        isContactAutoCreationEnabled: false,
        contactAutoCreationPolicy: MessageChannelContactAutoCreationPolicy.NONE,
      },
    );

    await runMessageChannelSync(channel.channelId);
    await waitForAllJobsToFinish();
  }, 180000);

  afterAll(async () => {
    if (!isChannelCleanedUp) {
      await channel?.cleanup();
    }
    await globalThis.testDataSource.query(
      `DELETE FROM ${WORKSPACE_SCHEMA}."messageChannelMessageAssociation" WHERE "id" = $1`,
      [messageChannelMessageAssociationId],
    );

    for (const { objectName, id } of fixtures.splice(0).reverse()) {
      await makeGraphqlApiRequest(
        destroyOneOperationFactory({
          objectMetadataSingularName: objectName,
          recordId: id,
          gqlFields: 'id',
        }),
      );
    }

    await revokeRoleWideAccessToChannelObjects();
  });

  it('links imported and earlier participants on an alias to the member who connected it', async () => {
    const account = await getCoreRepository<ConnectedAccountEntity>(
      ConnectedAccountEntity,
    ).findOneByOrFail({ id: channel.connectedAccountId });

    expect(account.handleAliases).toEqual([ALIAS, pending, delegated]);
    expect(account.memberEmailAliases).toEqual([ALIAS]);
    expect(await findParticipantWorkspaceMemberIds(ALIAS)).toEqual([
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    ]);
    expect(await findParticipantWorkspaceMemberIds(EXTERNAL_HANDLE)).toEqual([
      null,
    ]);
  }, 60000);

  it('rematches when verification changes without a change of address', async () => {
    const aliasManager = getAppProviderByClassName<EmailAliasManagerService>(
      'EmailAliasManagerService',
    );
    const refresh = async (verificationStatus: string) => {
      google.serveSendAs([{ ...verifiedAlias, verificationStatus }]);
      const connectedAccount = await getCoreRepository<ConnectedAccountEntity>(
        ConnectedAccountEntity,
      ).findOneByOrFail({ id: channel.connectedAccountId });

      await aliasManager.refreshHandleAliases({
        connectedAccount,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
      });
      await waitForAllJobsToFinish();
    };

    await refresh('pending');
    expect(await findParticipantWorkspaceMemberIds(ALIAS)).toEqual([
      null,
      null,
    ]);

    await refresh('accepted');
    expect(await findParticipantWorkspaceMemberIds(ALIAS)).toEqual([
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    ]);
  });

  it('unlinks the earlier participant once the account is deleted', async () => {
    await channel.cleanup();
    isChannelCleanedUp = true;
    await waitForAllJobsToFinish();

    expect(await findParticipantWorkspaceMemberIds(ALIAS)).toEqual([null]);
  }, 60000);
});
