import { randomUUID } from 'node:crypto';

import { buildCreatedMetadataEventBatch } from 'test/integration/metadata/suites/utils/build-created-metadata-event-batch.util';
import { collectMetadataWebhookRecordIds } from 'test/integration/metadata/suites/utils/collect-metadata-webhook-record-ids.util';
import {
  createWebhook,
  deleteWebhook,
} from 'test/integration/metadata/suites/utils/webhook-test.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { VIEW_CHILD_METADATA_NAMES } from 'src/engine/metadata-modules/view/constants/view-child-metadata-names.constant';
import { getMetadataEventVisibility } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-visibility.util';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

describe('private metadata webhooks (integration)', () => {
  let unlistedViewId: string;
  let workspaceViewId: string;
  let webhookId: string;

  const findSentRecordIds = async (
    batchInput: Parameters<typeof buildCreatedMetadataEventBatch>[0],
  ) => {
    const metadataEventBatch = buildCreatedMetadataEventBatch(batchInput);
    const [event] = metadataEventBatch.events;
    const maps = await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(metadataEventBatch.workspaceId, [
      'flatViewMaps',
      'flatWorkflowMaps',
    ]);

    metadataEventBatch.visibilityByRecordId = {
      [event.recordId]: getMetadataEventVisibility(event, {
        before: maps,
        after: maps,
      }),
    };

    return collectMetadataWebhookRecordIds({ metadataEventBatch, webhookId });
  };

  beforeAll(async () => {
    unlistedViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: {
        name: 'Guest private webhook companies',
        isPrivate: true,
      },
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
    workspaceViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: {
        name: 'Workspace webhook companies',
        isPrivate: false,
      },
    });

    const response = await createWebhook({
      input: {
        targetUrl: 'https://example.com/webhook',
        operations: ['*.*'],
      },
    });

    expect(response.body.errors).toBeUndefined();
    webhookId = response.body.data.createWebhook.id;
  });

  afterAll(async () => {
    await deleteWebhook({ id: webhookId });

    await destroyOneView({
      viewId: unlistedViewId,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
    await destroyOneView({ viewId: workspaceViewId });
  });

  it('should only send a workspace view', async () => {
    expect(
      await findSentRecordIds({
        metadataName: 'view',
        record: { id: unlistedViewId, isPrivate: true },
      }),
    ).toEqual([]);
    expect(
      await findSentRecordIds({
        metadataName: 'view',
        record: { id: workspaceViewId, isPrivate: false },
      }),
    ).toEqual([workspaceViewId]);
  });

  it.each(VIEW_CHILD_METADATA_NAMES)(
    'should only send a %s whose parent view is a workspace view',
    async (metadataName) => {
      const childOfWorkspaceViewId = randomUUID();

      expect(
        await findSentRecordIds({
          metadataName,
          record: { id: randomUUID(), viewId: unlistedViewId },
        }),
      ).toEqual([]);
      expect(
        await findSentRecordIds({
          metadataName,
          record: { id: randomUUID(), viewId: randomUUID() },
        }),
      ).toEqual([]);
      expect(
        await findSentRecordIds({
          metadataName,
          record: { id: childOfWorkspaceViewId, viewId: workspaceViewId },
        }),
      ).toEqual([childOfWorkspaceViewId]);
    },
  );

  it('should only send workspace navigation menu items', async () => {
    const workspaceItemId = randomUUID();

    expect(
      await findSentRecordIds({
        metadataName: 'navigationMenuItem',
        record: { id: randomUUID(), userWorkspaceId: randomUUID() },
      }),
    ).toEqual([]);
    expect(
      await findSentRecordIds({
        metadataName: 'navigationMenuItem',
        record: { id: workspaceItemId, userWorkspaceId: null },
      }),
    ).toEqual([workspaceItemId]);
  });

  it('should only send a workspace workflow', async () => {
    const workspaceWorkflowId = randomUUID();

    expect(
      await findSentRecordIds({
        metadataName: 'workflow',
        record: { id: randomUUID(), isPrivate: true },
      }),
    ).toEqual([]);
    expect(
      await findSentRecordIds({
        metadataName: 'workflow',
        record: { id: workspaceWorkflowId, isPrivate: false },
      }),
    ).toEqual([workspaceWorkflowId]);
  });

  it('should not send a workflow version whose workflow is missing', async () => {
    const versionWithoutWorkflowId = randomUUID();

    expect(
      await findSentRecordIds({
        metadataName: 'workflowVersion',
        record: { id: randomUUID(), coreWorkflowId: randomUUID() },
      }),
    ).toEqual([]);
    expect(
      await findSentRecordIds({
        metadataName: 'workflowVersion',
        record: { id: versionWithoutWorkflowId, coreWorkflowId: null },
      }),
    ).toEqual([versionWithoutWorkflowId]);
  });
});
