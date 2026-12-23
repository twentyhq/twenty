import { t } from '@lingui/core/macro';
import {
  extractAndSanitizeObjectStringFields,
  isDefined,
} from 'twenty-shared/utils';

import { type FlatViewFieldGroupMaps } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group-maps.type';
import { findActiveFlatEntityById } from 'src/engine/metadata-modules/overrides/utils/find-active-flat-entity-by-id.util';
import { type DestroyViewFieldGroupInput } from 'src/engine/metadata-modules/view-field-group/dtos/inputs/destroy-view-field-group.input';
import {
  ViewFieldGroupException,
  ViewFieldGroupExceptionCode,
} from 'src/engine/metadata-modules/view-field-group/exceptions/view-field-group.exception';
import { type FlatViewFieldGroup } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group.type';

export const fromDestroyViewFieldGroupInputToFlatViewFieldGroupOrThrow = ({
  destroyViewFieldGroupInput,
  flatViewFieldGroupMaps,
}: {
  destroyViewFieldGroupInput: DestroyViewFieldGroupInput;
  flatViewFieldGroupMaps: FlatViewFieldGroupMaps;
}): FlatViewFieldGroup => {
  const { id: viewFieldGroupId } = extractAndSanitizeObjectStringFields(
    destroyViewFieldGroupInput,
    ['id'],
  );

  const existingFlatViewFieldGroupToDestroy = findActiveFlatEntityById({
    metadataName: 'viewFieldGroup',
    flatEntityId: viewFieldGroupId,
    flatEntityMaps: flatViewFieldGroupMaps,
  });

  if (!isDefined(existingFlatViewFieldGroupToDestroy)) {
    throw new ViewFieldGroupException(
      t`View field group to destroy not found`,
      ViewFieldGroupExceptionCode.VIEW_FIELD_GROUP_NOT_FOUND,
    );
  }

  return existingFlatViewFieldGroupToDestroy;
};
