import { findWorkspaceCustomApplicationId } from 'test/integration/metadata/suites/application-default-role/utils/find-application-default-role.util';
import { updateMessageChannelVisibility } from 'test/integration/permissions/channel-visibility/utils/update-message-channel-visibility.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED } from 'twenty-shared/constants';
import { type ObjectRecordEvent } from 'twenty-shared/database-events';
import { MessageChannelVisibility } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { MESSAGE_CHANNEL_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/constants/message-channel-seed-ids.constant';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const workspaceId = SEED_APPLE_WORKSPACE_ID;

const SUBJECT = 'Quarterly pricing';
const TEXT = 'Discount of 40% for the renewal';

const findJonyMessageId = async (): Promise<string> => {
  const [association] = await globalThis.testDataSource.query(
    `SELECT "messageId" FROM "${getWorkspaceSchemaName(workspaceId)}"."messageChannelMessageAssociation" WHERE "messageChannelId" = $1 AND "deletedAt" IS NULL LIMIT 1`,
    [MESSAGE_CHANNEL_DATA_SEED_IDS.JONY],
  );

  return association.messageId;
};

const deliverMessageUpdatedEventToApplication = async (
  messageId: string,
): Promise<ObjectRecordEvent[]> => {
  const { flatObjectMetadataMaps } =
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(workspaceId, ['flatObjectMetadataMaps']);
  const messageObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: await findObjectMetadataIdByName('message'),
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(messageObjectMetadata)) {
    throw new Error('Message object metadata is missing');
  }

  return getAppProviderByClassName<RecordEventPermissionsReadService>(
    'RecordEventPermissionsReadService',
  ).filterReadableEvents({
    authContext: {
      type: 'application',
      workspace: { id: workspaceId },
      application: { id: await findWorkspaceCustomApplicationId() },
    },
    eventBatch: {
      name: 'message.updated',
      workspaceId,
      objectMetadata: messageObjectMetadata,
      events: [
        {
          recordId: messageId,
          properties: {
            before: { id: messageId, subject: 'Draft', text: TEXT },
            after: { id: messageId, subject: SUBJECT, text: TEXT },
            diff: { subject: { before: 'Draft', after: SUBJECT } },
            updatedFields: ['subject'],
          },
        },
      ] as ObjectRecordEvent[],
    },
  });
};

describe('channel visibility on database event payloads (integration)', () => {
  let messageId: string;

  beforeAll(async () => {
    messageId = await findJonyMessageId();
  });

  afterAll(async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });
  });

  it('should mask the subject and text of a metadata channel email for an application', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.METADATA,
    });

    const [event] = await deliverMessageUpdatedEventToApplication(messageId);

    expect(event.properties).toMatchObject({
      before: {
        subject: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
        text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      },
      after: {
        subject: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
        text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      },
      diff: {
        subject: {
          before: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
          after: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
        },
      },
      updatedFields: ['subject'],
    });
  });

  it('should keep the subject but mask the text of a subject channel email', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SUBJECT,
    });

    const [event] = await deliverMessageUpdatedEventToApplication(messageId);

    expect(event.properties).toMatchObject({
      after: {
        subject: SUBJECT,
        text: FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED,
      },
    });
  });

  it('should deliver a fully shared channel email unchanged', async () => {
    await updateMessageChannelVisibility({
      messageChannelId: MESSAGE_CHANNEL_DATA_SEED_IDS.JONY,
      visibility: MessageChannelVisibility.SHARE_EVERYTHING,
    });

    const [event] = await deliverMessageUpdatedEventToApplication(messageId);

    expect(event.properties).toMatchObject({
      after: { subject: SUBJECT, text: TEXT },
      diff: { subject: { before: 'Draft', after: SUBJECT } },
    });
  });
});
