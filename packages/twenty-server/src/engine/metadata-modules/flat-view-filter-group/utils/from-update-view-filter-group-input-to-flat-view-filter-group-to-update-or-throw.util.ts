import {
  extractAndSanitizeObjectStringFields,
  isDefined,
  trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties,
} from 'twenty-shared/utils';

import { applyUpdateToOverridableFlatEntity } from 'src/engine/metadata-modules/overrides/utils/apply-update-to-overridable-flat-entity.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { FLAT_VIEW_FILTER_GROUP_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-filter-group/constants/flat-view-filter-group-editable-properties.constant';
import { type FlatViewFilterGroupMaps } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group-maps.type';
import { type UpdateViewFilterGroupInput } from 'src/engine/metadata-modules/view-filter-group/dtos/inputs/update-view-filter-group.input';
import {
  ViewFilterGroupException,
  ViewFilterGroupExceptionCode,
} from 'src/engine/metadata-modules/view-filter-group/exceptions/view-filter-group.exception';
import { type UniversalFlatViewFilterGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter-group.type';

export const fromUpdateViewFilterGroupInputToFlatViewFilterGroupToUpdateOrThrow =
  ({
    updateViewFilterGroupInput: rawUpdateViewFilterGroupInput,
    flatViewFilterGroupMaps,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
  }: {
    callerApplicationUniversalIdentifier: string;
    workspaceCustomApplicationUniversalIdentifier: string;
    // null moves a group to the top level, which the GraphQL input type omits
    updateViewFilterGroupInput: Omit<
      UpdateViewFilterGroupInput,
      'parentViewFilterGroupId' | 'positionInViewFilterGroup'
    > & {
      id: string;
      parentViewFilterGroupId?: string | null;
      positionInViewFilterGroup?: number | null;
    };
    flatViewFilterGroupMaps: FlatViewFilterGroupMaps;
  }): UniversalFlatViewFilterGroup => {
    const { id: viewFilterGroupToUpdateId } =
      trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
        rawUpdateViewFilterGroupInput,
        ['id'],
      );

    const existingFlatViewFilterGroupToUpdate = findActiveFlatEntityById({
      metadataName: 'viewFilterGroup',
      flatEntityId: viewFilterGroupToUpdateId,
      flatEntityMaps: flatViewFilterGroupMaps,
    });

    if (!isDefined(existingFlatViewFilterGroupToUpdate)) {
      throw new ViewFilterGroupException(
        'View filter group not found',
        ViewFilterGroupExceptionCode.VIEW_FILTER_GROUP_NOT_FOUND,
      );
    }

    const updatedEditableFieldProperties = extractAndSanitizeObjectStringFields(
      rawUpdateViewFilterGroupInput,
      FLAT_VIEW_FILTER_GROUP_EDITABLE_PROPERTIES,
    );

    return applyUpdateToOverridableFlatEntity({
      metadataName: 'viewFilterGroup',
      flatEntity: existingFlatViewFilterGroupToUpdate,
      update: updatedEditableFieldProperties,
      callerApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
      relatedFlatEntityMaps: { flatViewFilterGroupMaps },
    });
  };
