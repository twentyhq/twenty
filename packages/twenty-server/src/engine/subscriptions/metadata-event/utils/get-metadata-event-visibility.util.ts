import { isNonEmptyString, isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import {
  type MetadataEventRestriction,
  type MetadataEventVisibility,
} from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { getMetadataEventParentName } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-parent-name.util';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

type ParentMaps = Pick<AllFlatEntityMaps, 'flatViewMaps' | 'flatWorkflowMaps'>;

export const getMetadataEventVisibility = (
  event: MetadataEvent,
  maps?: { before: ParentMaps; after: ParentMaps },
): MetadataEventVisibility => {
  const { metadataName } = event;
  const parentName = getMetadataEventParentName(metadataName);

  const getEntity = (record: Record<string, unknown>, parents?: ParentMaps) => {
    if (!isDefined(parentName)) {
      return record;
    }

    const flatEntityId =
      parentName === 'view' ? record.viewId : record.coreWorkflowId;

    if (!isDefined(parents) || !isNonEmptyString(flatEntityId)) {
      return undefined;
    }

    return parentName === 'view'
      ? findFlatEntityByIdInFlatEntityMaps({
          flatEntityId,
          flatEntityMaps: parents.flatViewMaps,
        })
      : findFlatEntityByIdInFlatEntityMaps({
          flatEntityId,
          flatEntityMaps: parents.flatWorkflowMaps,
        });
  };

  const getRestriction = (
    record: Record<string, unknown>,
    parents?: ParentMaps,
  ): MetadataEventRestriction | undefined => {
    if (metadataName === 'navigationMenuItem') {
      const owner = record.userWorkspaceId;

      return isNull(owner)
        ? undefined
        : { ownerUserWorkspaceId: isNonEmptyString(owner) ? owner : null };
    }

    if (
      !isPrivatableMetadataName(parentName ?? metadataName) ||
      (metadataName === 'workflowVersion' && isNull(record.coreWorkflowId))
    ) {
      return undefined;
    }

    const entity = getEntity(record, parents);

    if (entity?.isPrivate === false) {
      return undefined;
    }

    if (entity?.isPrivate !== true) {
      return { ownerUserWorkspaceId: null };
    }

    return {
      ownerUserWorkspaceId: isNonEmptyString(entity.createdByUserWorkspaceId)
        ? entity.createdByUserWorkspaceId
        : null,
      metadataId: isNonEmptyString(entity.id) ? entity.id : undefined,
    };
  };

  return {
    before:
      event.type === 'created'
        ? undefined
        : getRestriction(event.properties.before, maps?.before),
    after:
      event.type === 'deleted'
        ? undefined
        : getRestriction(event.properties.after, maps?.after),
  };
};
