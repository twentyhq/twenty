import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
  trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties,
} from 'twenty-shared/utils';

import { FLAT_VIEW_SORT_EDITABLE_PROPERTIES } from 'src/engine/metadata-modules/flat-view-sort/constants/flat-view-sort-editable-properties.constant';
import { type UpdateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/update-view-sort.input';
import {
  ViewSortException,
  ViewSortExceptionCode,
} from 'src/engine/metadata-modules/view-sort/exceptions/view-sort.exception';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';
import { type FlatViewSortMaps } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort-maps.type';
import { applyUpdateToOverridableFlatEntity } from 'src/engine/metadata-modules/overrides/utils/apply-update-to-overridable-flat-entity.util';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

export const fromUpdateViewSortInputToFlatViewSortToUpdateOrThrow = ({
  updateViewSortInput: rawUpdateViewSortInput,
  flatViewSortMaps,
  flatFieldMetadataMaps,
  callerApplicationUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
}: {
  callerApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  updateViewSortInput: UpdateViewSortInput;
  flatViewSortMaps: FlatViewSortMaps;
} & Pick<
  AllFlatEntityMaps,
  'flatFieldMetadataMaps'
>): UniversalFlatViewSort => {
  const { id: viewSortToUpdateId } =
    trimAndRemoveDuplicatedWhitespacesFromObjectStringProperties(
      rawUpdateViewSortInput,
      ['id'],
    );

  const existingFlatViewSortToUpdate = findActiveFlatEntityById({
    metadataName: 'viewSort',
    flatEntityId: viewSortToUpdateId,
    flatEntityMaps: flatViewSortMaps,
  });

  if (!isDefined(existingFlatViewSortToUpdate)) {
    throw new ViewSortException(
      t`View sort not found`,
      ViewSortExceptionCode.VIEW_SORT_NOT_FOUND,
    );
  }

  const updatedEditableSortProperties = extractAndSanitizeObjectStringFields(
    rawUpdateViewSortInput.update,
    FLAT_VIEW_SORT_EDITABLE_PROPERTIES,
  );

  return applyUpdateToOverridableFlatEntity({
    metadataName: 'viewSort',
    flatEntity: existingFlatViewSortToUpdate,
    update: updatedEditableSortProperties,
    callerApplicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    relatedFlatEntityMaps: { flatFieldMetadataMaps },
  });
};
