import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
  trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties,
} from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { applyUpdateToOverridableFlatEntity } from 'src/engine/metadata-modules/overrides/utils/apply-update-to-overridable-flat-entity.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { FLAT_VIEW_FILTER_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-filter/constants/flat-view-filter-editable-properties.constant';
import { type FlatViewFilterMaps } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter-maps.type';
import { type UpdateViewFilterInput } from 'src/engine/metadata-modules/view-filter/dtos/inputs/update-view-filter.input';
import {
  ViewFilterException,
  ViewFilterExceptionCode,
} from 'src/engine/metadata-modules/view-filter/exceptions/view-filter.exception';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';

export const fromUpdateViewFilterInputToFlatViewFilterToUpdateOrThrow = ({
  updateViewFilterInput: rawUpdateViewFilterInput,
  flatViewFilterMaps,
  flatFieldMetadataMaps,
  flatViewFilterGroupMaps,
  callerApplicationUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  callerApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  updateViewFilterInput: UpdateViewFilterInput;
  flatViewFilterMaps: FlatViewFilterMaps;
} & Pick<
  AllFlatEntityMaps,
  'flatFieldMetadataMaps' | 'flatViewFilterGroupMaps'
>): UniversalFlatViewFilter => {
  const { id: viewFilterToUpdateId } =
    trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
      rawUpdateViewFilterInput,
      ['id'],
    );

  const existingFlatViewFilterToUpdate = findActiveFlatEntityById({
    metadataName: 'viewFilter',
    flatEntityId: viewFilterToUpdateId,
    flatEntityMaps: flatViewFilterMaps,
  });

  if (!isDefined(existingFlatViewFilterToUpdate)) {
    throw new ViewFilterException(
      t`View filter to update not found`,
      ViewFilterExceptionCode.VIEW_FILTER_NOT_FOUND,
    );
  }

  const updatedEditableFieldProperties = extractAndSanitizeObjectStringFields(
    rawUpdateViewFilterInput.update,
    FLAT_VIEW_FILTER_EDITABLE_PROPERTIES,
  );

  return applyUpdateToOverridableFlatEntity({
    metadataName: 'viewFilter',
    flatEntity: existingFlatViewFilterToUpdate,
    update: updatedEditableFieldProperties,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    relatedFlatEntityMaps: { flatFieldMetadataMaps, flatViewFilterGroupMaps },
  });
};
