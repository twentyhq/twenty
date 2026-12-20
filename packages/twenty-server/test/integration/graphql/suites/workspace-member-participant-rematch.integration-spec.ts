import { randomUUID } from 'crypto';

import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findRecordNodesByFilter } from 'test/integration/utils/find-records-by-filter.util';
import {
  grantRoleWideAccessToChannelObjects,
  revokeRoleWideAccessToChannelObjects,
} from 'test/integration/utils/role-wide-access-to-channel-objects.util';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { type MatchParticipantService } from 'src/modules/match-participant/match-participant.service';
import { type MessageParticipantWorkspaceEntity } from 'src/modules/messaging/common/standard-objects/message-participant.workspace-entity';

const OLD_EMAIL = `jane-old-${randomUUID()}@apple.dev`;
const WORKSPACE_SCHEMA = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

describe('participant rematch when a workspace member is created or changes email', () => {
  const fixtures: { objectName: string; id: string }[] = [];
  let messageId: string;
  let appMessageId: string;
  const appMessageChannelMessageAssociationId = randomUUID();

  const create = async ({
    objectName,
    input,
  }: {
    objectName: string;
    input: object;
  }) => {
    const id = randomUUID();
    const response = await createOneOperation({
      objectMetadataSingularName: objectName,
      input: { id, ...input },
    });

    expect(response.errors).toBeUndefined();
    fixtures.push({ objectName, id });

    return id;
  };

  beforeAll(async () => {
    await grantRoleWideAccessToChannelObjects();

    const messageThreadId = await create({
      objectName: 'messageThread',
      input: {},
    });

    messageId = await create({
      objectName: 'message',
      input: {
        messageThreadId,
        subject: 'Member rematch',
        receivedAt: '2026-01-01T12:00:00.000Z',
      },
    });
    await create({
      objectName: 'messageParticipant',
      input: {
        messageId,
        handle: 'jane.austen@apple.dev',
        role: 'FROM',
      },
    });
    await create({
      objectName: 'messageParticipant',
      input: {
        messageId,
        handle: OLD_EMAIL,
        role: 'TO',
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      },
    });

    appMessageId = await create({
      objectName: 'message',
      input: {
        messageThreadId,
        subject: 'Member rematch on an app channel',
        receivedAt: '2026-01-01T12:00:00.000Z',
      },
    });
    await create({
      objectName: 'messageParticipant',
      input: {
        messageId: appMessageId,
        handle: 'jane.austen@apple.dev',
        role: 'FROM',
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      },
    });
    await global.testDataSource.query(
      `UPDATE core."messageChannel" SET "type" = 'APP' WHERE "id" = $1`,
      [MESSAGE_CHANNEL_DATA_SEED_IDS.SALES],
    );
    await global.testDataSource.query(
      `INSERT INTO ${WORKSPACE_SCHEMA}."messageChannelMessageAssociation" ("id", "messageId", "messageChannelId") VALUES ($1, $2, $3)`,
      [
        appMessageChannelMessageAssociationId,
        appMessageId,
        MESSAGE_CHANNEL_DATA_SEED_IDS.SALES,
      ],
    );
  });

  afterAll(async () => {
    await global.testDataSource.query(
      `DELETE FROM ${WORKSPACE_SCHEMA}."messageChannelMessageAssociation" WHERE "id" = $1`,
      [appMessageChannelMessageAssociationId],
    );
    await global.testDataSource.query(
      `UPDATE core."messageChannel" SET "type" = 'EMAIL' WHERE "id" = $1`,
      [MESSAGE_CHANNEL_DATA_SEED_IDS.SALES],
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

  it('links participants on the member email and unlinks those left on an email the member no longer has', async () => {
    await getAppProviderByClassName<
      MatchParticipantService<MessageParticipantWorkspaceEntity>
    >('MatchParticipantService').matchParticipantsForWorkspaceMembers({
      participantMatching: {
        workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
      },
      objectMetadataName: 'messageParticipant',
      workspaceId: SEED_APPLE_WORKSPACE_ID,
    });

    const participants = await findRecordNodesByFilter<{
      handle: string;
      workspaceMemberId: string | null;
    }>(
      'messageParticipant',
      'messageParticipants',
      'handle workspaceMemberId',
      {
        messageId: { eq: messageId },
      },
    );

    expect(
      Object.fromEntries(
        participants.map(({ handle, workspaceMemberId }) => [
          handle,
          workspaceMemberId,
        ]),
      ),
    ).toEqual({
      'jane.austen@apple.dev': WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      [OLD_EMAIL]: null,
    });
  });

  it('leaves participants of app channel messages as the app linked them', async () => {
    const [appParticipant] = await findRecordNodesByFilter<{
      workspaceMemberId: string | null;
    }>('messageParticipant', 'messageParticipants', 'workspaceMemberId', {
      messageId: { eq: appMessageId },
    });

    expect(appParticipant.workspaceMemberId).toBe(
      WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    );
  });
});
