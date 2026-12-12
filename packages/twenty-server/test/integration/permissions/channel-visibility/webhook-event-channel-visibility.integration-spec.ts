import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import {
  createWebhook,
  deleteWebhook,
} from 'test/integration/metadata/suites/utils/webhook-test.util';
import { updateMessageChannelVisibility } from 'test/integration/permissions/channel-visibility/utils/update-message-channel-visibility.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { MessageChannelVisibility } from 'twenty-shared/types';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type CallWebhookJobsJob } from 'src/engine/metadata-modules/webhook/jobs/call-webhook-jobs.job';
import { type CallWebhookJobData } from 'src/engine/metadata-modules/webhook/types/webhook-job-data.type';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const findJonyMessageId = async (): Promise<string> => {
  const response = await makeGraphqlApiRequest(
    findManyOperationFactory({
      objectMetadataSingularName: 'message',
      objectMetadataPluralName: 'messages',
      gqlFields: 'id',
      filter: {
        messageChannelMessageAssociations: {
          messageChannelId: { eq: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY },
        },
      },
    }),
    APPLE_JONY_MEMBER_ACCESS_TOKEN,
  );

  expect(response.body.errors).toBeUndefined();

  return response.body.data.messages.edges[0].node.id;
};

describe('webhook events of a message in a channel the webhook cannot see', () => {
  let objectMetadataId: string;
  let messageId: string;
  let roleId: string;
  let webhookId: string;

  beforeAll(async () => {
    objectMetadataId = await findObjectMetadataIdByName('message');
    messageId = await findJonyMessageId();

    const { data } = await createOneRole({
      input: {
        label: 'Webhook Event Channel Visibility Role',
        canUpdateAllSettings: false,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
      },
    });

    roleId = data.createOneRole.id;

    const response = await createWebhook({
      input: {
        targetUrl: 'https://example.com/webhook',
        operations: ['message.updated'],
        roleId,
      },
    });

    expect(response.body.errors).toBeUndefined();

    webhookId = response.body.data.createWebhook.id;
  });

  afterAll(async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
    await deleteWebhook({ id: webhookId });
    await deleteOneRole({ input: { idToDelete: roleId } });
  });

  const sendMessageUpdatedEvent = async (): Promise<CallWebhookJobData> => {
    const addJob = jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.webhookQueue),
        ),
        'add',
      )
      .mockResolvedValue(undefined);

    await getAppProviderByClassName<CallWebhookJobsJob>(
      'CallWebhookJobsJob',
    ).handle({
      name: 'message.updated',
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadata: { id: objectMetadataId, nameSingular: 'message' },
      events: [
        {
          eventId: 'event-1',
          recordId: messageId,
          properties: {
            before: {
              id: messageId,
              subject: 'Private subject before',
              text: 'Private body before',
            },
            after: {
              id: messageId,
              subject: 'Private subject after',
              text: 'Private body after',
            },
            diff: {
              subject: {
                before: 'Private subject before',
                after: 'Private subject after',
              },
              text: {
                before: 'Private body before',
                after: 'Private body after',
              },
            },
            updatedFields: ['subject', 'text'],
          },
        },
      ],
    });

    const webhookJobs = addJob.mock.calls
      .flatMap(([, jobData]) => jobData as CallWebhookJobData[])
      .filter((jobData) => jobData.webhookId === webhookId);

    addJob.mockRestore();

    expect(webhookJobs).toHaveLength(1);

    return webhookJobs[0];
  };

  it('masks the subject and body when the channel shares metadata only', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.METADATA,
    });

    const webhookJob = await sendMessageUpdatedEvent();

    expect(webhookJob.record.subject).toBe(
      FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    );
    expect(webhookJob.record.text).toBe(
      FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    );
    expect(JSON.stringify(webhookJob)).not.toContain('Private');
  });

  it('keeps the subject and masks the body when the channel shares subjects', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SUBJECT,
    });

    const webhookJob = await sendMessageUpdatedEvent();

    expect(webhookJob.record.subject).toBe('Private subject after');
    expect(webhookJob.record.text).toBe(
      FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
    );
  });

  it('delivers the content when the channel shares everything', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });

    const webhookJob = await sendMessageUpdatedEvent();

    expect(webhookJob.record.subject).toBe('Private subject after');
    expect(webhookJob.record.text).toBe('Private body after');
  });
});
