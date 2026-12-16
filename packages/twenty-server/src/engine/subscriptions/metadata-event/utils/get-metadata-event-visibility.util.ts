import { isNonEmptyString, isNull } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { isPrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-metadata-name.util';
import { type MetadataEventParentVisibility } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { getMetadataEventParentName } from 'src/engine/subscriptions/metadata-event/utils/get-metadata-event-parent-name.util';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

export type MetadataEventRestriction = {
  ownerUserWorkspaceId?: string;
  metadataId?: string;
};

export const getMetadataEventVisibility = (
  event: MetadataEvent,
  parentVisibility?: MetadataEventParentVisibility,
) => {
  const { metadataName } = event;
  const parentName = getMetadataEventParentName(metadataName);

  const getRestriction = (
    record: Record<string, unknown> | undefined,
    side: 'before' | 'after',
  ): MetadataEventRestriction | undefined => {
    if (metadataName === 'navigationMenuItem') {
      if (isNull(record?.userWorkspaceId)) {
        return undefined;
      }

      return isNonEmptyString(record?.userWorkspaceId)
        ? { ownerUserWorkspaceId: record?.userWorkspaceId }
        : {};
    }

    if (
      !isPrivatableMetadataName(parentName ?? metadataName) ||
      (metadataName === 'workflowVersion' && isNull(record?.coreWorkflowId))
    ) {
      return undefined;
    }

    const entity = isDefined(parentName) ? parentVisibility?.[side] : record;

    if (entity?.isPrivate === false) {
      return undefined;
    }

    if (entity?.isPrivate !== true) {
      return {};
    }

    return {
      ownerUserWorkspaceId: isNonEmptyString(entity.createdByUserWorkspaceId)
        ? entity.createdByUserWorkspaceId
        : undefined,
      metadataId: isNonEmptyString(entity.id) ? entity.id : undefined,
    };
  };

  return {
    before:
      event.type === 'created'
        ? undefined
        : getRestriction(event.properties.before, 'before'),
    after:
      event.type === 'deleted'
        ? undefined
        : getRestriction(event.properties.after, 'after'),
  };
};
