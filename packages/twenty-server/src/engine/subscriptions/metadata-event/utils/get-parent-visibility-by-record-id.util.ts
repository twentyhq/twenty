import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { getMetadataEventParentName } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-parent-name.util';

type ParentMaps = Pick<AllFlatEntityMaps, 'flatViewMaps' | 'flatWorkflowMaps'>;

export const getParentVisibilityByRecordId = ({
  metadataName,
  events,
  before,
  after,
}: Pick<MetadataEventBatch, 'metadataName' | 'events'> & {
  before: ParentMaps;
  after: ParentMaps;
}): MetadataEventBatch['parentVisibilityByRecordId'] => {
  const parentName = getMetadataEventParentName(metadataName);

  if (!isDefined(parentName)) {
    return undefined;
  }

  const getParent = (record: Record<string, unknown>, maps: ParentMaps) => {
    const parentId =
      parentName === 'workflow' ? record.coreWorkflowId : record.viewId;

    if (!isNonEmptyString(parentId)) {
      return undefined;
    }

    const parent =
      parentName === 'workflow'
        ? findFlatEntityByIdInFlatEntityMaps({
            flatEntityMaps: maps.flatWorkflowMaps,
            flatEntityId: parentId,
          })
        : findFlatEntityByIdInFlatEntityMaps({
            flatEntityMaps: maps.flatViewMaps,
            flatEntityId: parentId,
          });

    if (!isDefined(parent)) {
      return undefined;
    }

    const { id, isPrivate, createdByUserWorkspaceId } = parent;

    return { id, isPrivate, createdByUserWorkspaceId };
  };

  return Object.fromEntries(
    events.map((event) => [
      event.recordId,
      {
        before:
          event.type === 'created'
            ? undefined
            : getParent(event.properties.before, before),
        after:
          event.type === 'deleted'
            ? undefined
            : getParent(event.properties.after, after),
      },
    ]),
  );
};
