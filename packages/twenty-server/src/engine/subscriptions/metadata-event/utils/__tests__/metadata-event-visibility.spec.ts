import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { getWorkspaceVisibleMetadataEvent } from 'src/engine/metadata-modules/webhook/utils/get-workspace-visible-metadata-event.util';
import { getMetadataEventForUser } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-for-user.util';
import { getMetadataEventVisibility } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-visibility.util';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

const privateRecord = {
  id: 'id',
  name: 'Private',
  isPrivate: true,
  createdByUserWorkspaceId: 'owner',
};
const after = { ...privateRecord, name: 'Public', isPrivate: false };
const properties = {
  before: privateRecord,
  after,
  updatedFields: ['name'],
  diff: { name: { before: privateRecord.name, after: after.name } },
};

it.each(['view', 'workflow', 'agent'])(
  'omits private %s history from webhooks',
  (metadataName) => {
    const event = {
      type: 'updated',
      metadataName,
      recordId: 'id',
      properties,
    } as unknown as MetadataEvent;

    expect(getWorkspaceVisibleMetadataEvent(event)).toEqual({
      ...event,
      properties: { after },
    });
    expect(event.properties).toHaveProperty('before', privateRecord);
  },
);

it('applies parent visibility to workflow versions without granting webhooks member access', () => {
  const version = { id: 'version', coreWorkflowId: 'id' };
  const update = {
    metadataName: 'workflowVersion',
    recordId: version.id,
    type: 'updated',
    properties: { before: version, after: version },
  } as unknown as MetadataEvent;
  const workflowMaps = (isPrivate: boolean) => {
    const maps = createEmptyAllFlatEntityMaps();

    maps.flatWorkflowMaps.universalIdentifierById.id = 'workflow';
    maps.flatWorkflowMaps.byUniversalIdentifier.workflow = {
      ...privateRecord,
      isPrivate,
    } as FlatWorkflow;

    return maps;
  };
  const visibility = getMetadataEventVisibility(update, {
    before: workflowMaps(false),
    after: workflowMaps(true),
  });
  const event = { ...update, entityName: update.metadataName, visibility };

  expect(getWorkspaceVisibleMetadataEvent(update)).toBeUndefined();
  expect(getWorkspaceVisibleMetadataEvent(update, visibility)).toBeUndefined();
  expect(
    getMetadataEventForUser({
      event,
      userWorkspaceId: 'reader',
      sharedMetadataIds: new Set(['id']),
    }),
  ).toEqual(event);
  expect(
    getMetadataEventForUser({ event, userWorkspaceId: 'other' }),
  ).toMatchObject({ type: 'deleted', properties: {} });
});
