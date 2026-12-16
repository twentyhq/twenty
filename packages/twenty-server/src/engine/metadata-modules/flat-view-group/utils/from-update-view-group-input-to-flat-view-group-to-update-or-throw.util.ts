import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
  trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties,
} from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { FLAT_VIEW_GROUP_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-group/constants/flat-view-group-editable-properties.constant';
import { applyUpdateToOverridableFlatEntity } from 'src/engine/metadata-modules/overrides/utils/apply-update-to-overridable-flat-entity.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type UpdateViewGroupInput } from 'src/engine/metadata-modules/view-group/dtos/inputs/update-view-group.input';
import {
  ViewGroupException,
  ViewGroupExceptionCode,
} from 'src/engine/metadata-modules/view-group/exceptions/view-group.exception';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';

export const fromUpdateViewGroupInputToFlatViewGroupToUpdateOrThrow = ({
  updateViewGroupInput: rawUpdateViewGroupInput,
  flatViewGroupMaps,
  callerApplicationUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  callerApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  updateViewGroupInput: UpdateViewGroupInput;
  flatViewGroupMaps: FlatEntityMaps<FlatViewGroup>;
}): UniversalFlatViewGroup => {
  const { id: viewGroupToUpdateId, update } =
    trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
      rawUpdateViewGroupInput,
      ['id'],
    );

  const existingFlatViewGroupToUpdate = findActiveFlatEntityById({
    metadataName: 'viewGroup',
    flatEntityId: viewGroupToUpdateId,
    flatEntityMaps: flatViewGroupMaps,
  });

  if (!isDefined(existingFlatViewGroupToUpdate)) {
    throw new ViewGroupException(
      t`View group to update not found`,
      ViewGroupExceptionCode.VIEW_GROUP_NOT_FOUND,
    );
  }
  const updatedEditableGroupProperties = extractAndSanitizeObjectStringFields(
    update,
    FLAT_VIEW_GROUP_EDITABLE_PROPERTIES,
  );

  return applyUpdateToOverridableFlatEntity({
    metadataName: 'viewGroup',
    flatEntity: existingFlatViewGroupToUpdate,
    update: updatedEditableGroupProperties,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    relatedFlatEntityMaps: {},
  });
};
