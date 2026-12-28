import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { findObjectMetadataIdByName } from 'test/integration/utils/find-object-metadata-id-by-name.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FieldMetadataType } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { applyReplacementTags } from 'src/engine/core-modules/emailing-domain/utils/apply-replacement-tags.util';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { type CampaignTrackingContentService } from 'src/modules/emailing/services/campaign-tracking-content.service';
import { type MessageCampaignBatchDeliveryService } from 'src/modules/emailing/services/message-campaign-batch-delivery.service';

const CAMPAIGN_ID = v4();
const PERSON_ID = v4();
const RECIPIENT_EMAIL = `${PERSON_ID}@example.com`;

describe('Campaign with a person formula reading the current workspace member', () => {
  let fieldMetadataId: string;

  const runAsSystem = <TResult>(
    work: (workspaceOrmManager: WorkspaceOrmManager) => Promise<TResult>,
  ) => {
    const workspaceOrmManager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );

    return workspaceOrmManager.executeInWorkspaceContext(
      () => work(workspaceOrmManager),
      buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
    );
  };

  const findSubjectSentAs = async (userWorkspaceId: string) => {
    const deliveryId = v4();

    await runAsSystem((workspaceOrmManager) =>
      workspaceOrmManager
        .getRepositoryWithoutPermissionChecks('campaignDelivery')
        .insert({
          id: deliveryId,
          campaignId: CAMPAIGN_ID,
          personId: PERSON_ID,
          recipientEmail: RECIPIENT_EMAIL,
          state: 'QUEUED',
        }),
    );

    const prepareBatch = jest.spyOn(
      getAppProviderByClassName<CampaignTrackingContentService>(
        'CampaignTrackingContentService',
      ),
      'prepareBatch',
    );

    await getAppProviderByClassName<MessageCampaignBatchDeliveryService>(
      'MessageCampaignBatchDeliveryService',
    ).processSendBatchJob({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      campaignId: CAMPAIGN_ID,
      userWorkspaceId,
      recipients: [
        { messageId: deliveryId, personId: PERSON_ID, email: RECIPIENT_EMAIL },
      ],
    });

    const [{ template, recipients }] = prepareBatch.mock.calls[0];

    return applyReplacementTags(template.subject, recipients[0].replacements);
  };

  beforeAll(async () => {
    fieldMetadataId = (
      await createOneFieldMetadata({
        expectToFail: false,
        input: {
          name: 'senderSignature',
          label: 'Sender signature',
          type: FieldMetadataType.TEXT,
          objectMetadataId: await findObjectMetadataIdByName('person'),
          isLabelSyncedWithName: false,
          formula: {
            expression: '"Best, " || $currentWorkspaceMember.name.firstName',
          },
        },
      })
    ).data.createOneField.id;

    await createOneOperation({
      objectMetadataSingularName: 'person',
      input: { id: PERSON_ID },
    });

    await runAsSystem((workspaceOrmManager) =>
      workspaceOrmManager
        .getRepositoryWithoutPermissionChecks('messageCampaign')
        .insert({ id: CAMPAIGN_ID, subject: '{{senderSignature}}' }),
    );
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await runAsSystem((workspaceOrmManager) =>
      workspaceOrmManager
        .getRepositoryWithoutPermissionChecks('campaignDelivery')
        .delete({ campaignId: CAMPAIGN_ID }),
    );
  });

  afterAll(async () => {
    await runAsSystem((workspaceOrmManager) =>
      workspaceOrmManager
        .getRepositoryWithoutPermissionChecks('messageCampaign')
        .delete({ id: CAMPAIGN_ID }),
    );
    await destroyOneOperation({
      objectMetadataSingularName: 'person',
      recordId: PERSON_ID,
    });
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: fieldMetadataId,
        updatePayload: { isActive: false },
      },
      gqlFields: 'id',
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: fieldMetadataId },
    });
  });

  it('should compute it for the member who launched the campaign', async () => {
    expect(await findSubjectSentAs(USER_WORKSPACE_DATA_SEED_IDS.JANE)).toBe(
      'Best, Jane',
    );
  });

  it('should keep sending once that member has left the workspace', async () => {
    expect(await findSubjectSentAs(v4())).toBe('Best, ');
  });
});
