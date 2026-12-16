import { randomUUID } from 'node:crypto';

import { buildCreatedMetadataEventBatch } from 'test/integration/metadata/suites/utils/build-created-metadata-event-batch.util';
import { findWorkspaceBroadcastEventOrThrow } from 'test/integration/metadata/suites/utils/find-workspace-broadcast-event-or-throw.util';
import {
  spyOnWorkspaceEventBroadcast,
  type WorkspaceEventBroadcastSpy,
} from 'test/integration/metadata/suites/utils/spy-on-workspace-event-broadcast.util';
import { createOneViewFilterGroup } from 'test/integration/metadata/suites/view-filter-group/utils/create-one-view-filter-group.util';
import { createOneViewOnObject } from 'test/integration/metadata/suites/view/utils/create-one-view-on-object.util';
import { destroyOneView } from 'test/integration/metadata/suites/view/utils/destroy-one-view.util';
import { updateOneView } from 'test/integration/metadata/suites/view/utils/update-one-view.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { ViewFilterGroupLogicalOperator } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type MetadataEventEmitter } from 'src/engine/subscriptions/metadata-event/metadata-event-emitter';
import { type MetadataEventPublisher } from 'src/engine/subscriptions/metadata-event/metadata-event-publisher';
import { getMetadataEventForUser } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-for-user.util';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';

const { JANE, PHIL } = USER_WORKSPACE_DATA_SEED_IDS;

describe('unlisted view broadcast recipients (integration)', () => {
  let publisher: MetadataEventPublisher;
  let emitter: MetadataEventEmitter;
  let broadcastSpy: WorkspaceEventBroadcastSpy;
  let unlistedViewId: string;
  let workspaceViewId: string;

  const findRecipients = (entityName: string, recordId: string) => {
    const event = findWorkspaceBroadcastEventOrThrow({
      broadcastSpy,
      entityName,
      recordId,
    });

    return [JANE, PHIL].filter((userWorkspaceId) =>
      isDefined(getMetadataEventForUser({ event, userWorkspaceId })),
    );
  };

  const renameViewAndFindRecipients = async ({
    viewId,
    token,
  }: {
    viewId: string;
    token: string;
  }) => {
    await updateOneView({
      viewId,
      input: { id: viewId, name: `Renamed ${randomUUID()}` },
      gqlFields: 'id',
      expectToFail: false,
      token,
    });
    await emitter.drain();

    return findRecipients('view', viewId);
  };

  const createViewFilterGroupAndFindRecipients = async ({
    viewId,
    token,
  }: {
    viewId: string;
    token: string;
  }) => {
    const { data } = await createOneViewFilterGroup({
      expectToFail: false,
      gqlFields: 'id',
      token,
      input: {
        viewId,
        logicalOperator: ViewFilterGroupLogicalOperator.AND,
        positionInViewFilterGroup: 0,
      },
    });

    await emitter.drain();

    return findRecipients('viewFilterGroup', data.createViewFilterGroup.id);
  };

  const publishAndFindRecipients = async (
    batchInput: Parameters<typeof buildCreatedMetadataEventBatch>[0],
  ) => {
    await publisher.publish(buildCreatedMetadataEventBatch(batchInput));

    return findRecipients(batchInput.metadataName, batchInput.record.id);
  };

  beforeAll(async () => {
    publisher = getAppProviderByClassName('MetadataEventPublisher');
    emitter = getAppProviderByClassName('MetadataEventEmitter');

    unlistedViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: {
        name: 'Guest private broadcast companies',
        isPrivate: true,
      },
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
    workspaceViewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: {
        name: 'Workspace broadcast companies',
        isPrivate: false,
      },
    });

    await emitter.drain();
  });

  beforeEach(() => {
    broadcastSpy = spyOnWorkspaceEventBroadcast();
  });

  afterEach(async () => {
    await emitter.drain();
    broadcastSpy.mockRestore();
  });

  afterAll(async () => {
    await destroyOneView({
      viewId: unlistedViewId,
      token: APPLE_PHIL_GUEST_ACCESS_TOKEN,
    });
    await destroyOneView({ viewId: workspaceViewId });

    await emitter.drain();
  });

  it('should send an unlisted view and its children to the creator only', async () => {
    const token = APPLE_PHIL_GUEST_ACCESS_TOKEN;

    expect(
      await renameViewAndFindRecipients({ viewId: unlistedViewId, token }),
    ).toEqual([PHIL]);
    expect(
      await createViewFilterGroupAndFindRecipients({
        viewId: unlistedViewId,
        token,
      }),
    ).toEqual([PHIL]);
  });

  it('should send a workspace view and its children to everyone', async () => {
    const token = APPLE_JANE_ADMIN_ACCESS_TOKEN;

    expect(
      await createViewFilterGroupAndFindRecipients({
        viewId: workspaceViewId,
        token,
      }),
    ).toEqual([JANE, PHIL]);
    expect(
      await renameViewAndFindRecipients({ viewId: workspaceViewId, token }),
    ).toEqual([JANE, PHIL]);
  });

  it('should keep private view names out of workspace broadcasts when visibility changes', async () => {
    const privateName = 'Unlisted companies';
    const publicName = 'Shared companies';
    const viewId = await createOneViewOnObject({
      objectNameSingular: 'company',
      input: {
        name: privateName,
        isPrivate: true,
      },
      token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
    });

    const updateVisibility = async (isPrivate: boolean, name: string) => {
      await updateOneView({
        viewId,
        input: { id: viewId, isPrivate, name },
        gqlFields: 'id',
        expectToFail: false,
        token: APPLE_JANE_ADMIN_ACCESS_TOKEN,
      });
      await emitter.drain();

      const event = findWorkspaceBroadcastEventOrThrow({
        broadcastSpy,
        entityName: 'view',
        recordId: viewId,
        type: 'updated',
      });

      return {
        owner: getMetadataEventForUser({ event, userWorkspaceId: JANE }),
        guest: getMetadataEventForUser({ event, userWorkspaceId: PHIL }),
      };
    };

    const shared = await updateVisibility(false, publicName);

    expect(shared.owner?.properties).toMatchObject({
      before: { name: privateName },
      diff: { name: { before: privateName, after: publicName } },
    });
    expect(shared.guest?.type).toBe('updated');
    expect(shared.guest?.properties).toEqual({
      after: expect.objectContaining({ name: publicName, isPrivate: false }),
    });

    broadcastSpy.mockClear();
    const unlisted = await updateVisibility(true, privateName);

    expect(unlisted.owner?.type).toBe('updated');
    expect(unlisted.guest).toMatchObject({ type: 'deleted', recordId: viewId });
    expect(unlisted.guest?.properties).toEqual({});

    await destroyOneView({ viewId });
  });

  it('should send an unlisted view without a creator to nobody', async () => {
    expect(
      await publishAndFindRecipients({
        metadataName: 'view',
        record: {
          id: randomUUID(),
          isPrivate: true,
          createdByUserWorkspaceId: null,
        },
      }),
    ).toEqual([]);
  });

  it('should send a child whose parent view is missing to nobody', async () => {
    expect(
      await publishAndFindRecipients({
        metadataName: 'viewSort',
        record: { id: randomUUID(), viewId: randomUUID() },
      }),
    ).toEqual([]);
  });
});
