import { PermissionFlagType } from 'twenty-shared/constants';

import { createEmptyFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-flat-entity-maps.constant';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { getWorkspaceVisibleMetadataEvent } from 'src/engine/metadata-modules/webhook/utils/get-workspace-visible-metadata-event.util';
import { buildMetadataBroadcastEvents } from 'src/engine/subscriptions/metadata-event/utils/build-metadata-broadcast-events.util';
import { getMetadataEventVisibility } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-visibility.util';
import { getParentVisibilityByRecordId } from 'src/engine/subscriptions/metadata-event/utils/get-parent-visibility-by-record-id.util';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

const privateRecord = {
  id: 'record',
  name: 'Private name',
  createdByUserWorkspaceId: 'owner',
  isPrivate: true,
};
const publicRecord = {
  ...privateRecord,
  isPrivate: false,
  name: 'Public name',
};

const update = (
  metadataName: MetadataEvent['metadataName'],
  before: Record<string, unknown>,
  after: Record<string, unknown>,
) =>
  ({
    type: 'updated',
    metadataName,
    recordId: 'record',
    properties: {
      before,
      after,
      updatedFields: ['name'],
      diff: { name: { before: before.name, after: after.name } },
    },
  }) as unknown as MetadataEvent;

const broadcast = (
  event: MetadataEvent,
  sharedUserWorkspaceIdsByMetadataId = new Map<string, Set<string>>(),
) =>
  buildMetadataBroadcastEvents({
    event,
    ...getMetadataEventVisibility(event),
    sharedUserWorkspaceIdsByMetadataId,
  });

describe('metadata event visibility', () => {
  it.each(['view', 'agent', 'workflow'] as const)(
    'sends only the new %s to a webhook when it becomes public',
    (metadataName) => {
      const event = update(metadataName, privateRecord, publicRecord);

      expect(getWorkspaceVisibleMetadataEvent(event)).toEqual({
        type: 'updated',
        metadataName,
        recordId: 'record',
        properties: { after: publicRecord },
      });
      expect(event.properties).toHaveProperty('before', privateRecord);
    },
  );

  it('keeps the normal payload for workspace updates', () => {
    const event = update('view', publicRecord, {
      ...publicRecord,
      name: 'Renamed',
    });

    expect(getWorkspaceVisibleMetadataEvent(event)).toEqual(event);
    expect(broadcast(event)).toEqual([
      expect.objectContaining({
        type: 'updated',
        properties: event.properties,
      }),
    ]);
  });

  it('keeps shared readers on a private workflow version and only sends a removal to everyone else', () => {
    const version = { id: 'record', coreWorkflowId: 'workflow' };
    const event = update('workflowVersion', version, version);
    const parentVisibility = {
      before: { ...publicRecord, id: 'workflow' },
      after: { ...privateRecord, id: 'workflow' },
    };

    expect(
      getWorkspaceVisibleMetadataEvent(event, parentVisibility),
    ).toBeUndefined();

    const events = buildMetadataBroadcastEvents({
      event,
      ...getMetadataEventVisibility(event, parentVisibility),
      sharedUserWorkspaceIdsByMetadataId: new Map([
        ['workflow', new Set(['reader'])],
      ]),
    });

    expect(events).toHaveLength(2);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'updated',
        recipientUserWorkspaceIds: ['reader', 'owner'],
        requiredPermissionFlag: PermissionFlagType.WORKFLOWS,
      }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'deleted',
        recordId: 'record',
        properties: {},
        excludedUserWorkspaceIds: ['reader', 'owner'],
        requiredPermissionFlag: PermissionFlagType.WORKFLOWS,
      }),
    );
  });

  it('keeps shared workflow readers behind the permission and field filters', () => {
    const event = update('workflow', privateRecord, publicRecord);
    const events = broadcast(
      event,
      new Map([['record', new Set(['reader', 'owner'])]]),
    );

    expect(events).toHaveLength(2);
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'updated',
        recipientUserWorkspaceIds: ['reader', 'owner'],
        requiredPermissionFlag: PermissionFlagType.WORKFLOWS,
        properties: {
          before: { id: 'record' },
          after: { id: 'record' },
          updatedFields: ['name'],
        },
      }),
    );
    expect(events).toContainEqual(
      expect.objectContaining({
        type: 'updated',
        excludedUserWorkspaceIds: ['reader', 'owner'],
        requiredPermissionFlag: PermissionFlagType.WORKFLOWS,
        properties: { after: { id: 'record' } },
      }),
    );
  });

  it('uses the parent visibility at the time of a view filter change', () => {
    const maps = (isPrivate: boolean) => ({
      flatWorkflowMaps: createEmptyFlatEntityMaps(),
      flatViewMaps: {
        ...createEmptyFlatEntityMaps(),
        universalIdentifierById: { view: 'view' },
        byUniversalIdentifier: {
          view: {
            id: 'view',
            createdByUserWorkspaceId: 'owner',
            isPrivate,
          } as FlatView,
        },
      },
    });
    const after = { viewId: 'view', value: 'public' };
    const event = update(
      'viewFilter',
      { viewId: 'view', value: 'private' },
      after,
    );
    const parentVisibility = getParentVisibilityByRecordId({
      metadataName: event.metadataName,
      events: [event],
      before: maps(true),
      after: maps(false),
    })?.[event.recordId];

    expect(getWorkspaceVisibleMetadataEvent(event)).toBeUndefined();
    expect(getWorkspaceVisibleMetadataEvent(event, parentVisibility)).toEqual({
      metadataName: 'viewFilter',
      recordId: 'record',
      type: 'updated',
      properties: { after },
    });
    expect(
      buildMetadataBroadcastEvents({
        event,
        ...getMetadataEventVisibility(event, parentVisibility),
        sharedUserWorkspaceIdsByMetadataId: new Map(),
      }),
    ).toContainEqual(
      expect.objectContaining({
        excludedUserWorkspaceIds: ['owner'],
        properties: { after },
      }),
    );
  });

  it('omits private history when a navigation item changes owners', () => {
    const after = { userWorkspaceId: 'new', name: 'New' };
    const event = update(
      'navigationMenuItem',
      { userWorkspaceId: 'old', name: 'Old' },
      after,
    );

    expect(getWorkspaceVisibleMetadataEvent(event)).toBeUndefined();
    expect(broadcast(event)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'updated',
          recipientUserWorkspaceIds: ['new'],
          properties: { after },
        }),
        expect.objectContaining({
          type: 'deleted',
          recipientUserWorkspaceIds: ['old'],
          properties: {},
        }),
      ]),
    );
  });
});
