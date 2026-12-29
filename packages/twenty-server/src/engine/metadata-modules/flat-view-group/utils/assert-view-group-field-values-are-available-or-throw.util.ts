import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { type FlatViewGroupMaps } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group-maps.type';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';
import {
  ViewGroupException,
  ViewGroupExceptionCode,
} from 'src/engine/metadata-modules/view-group/exceptions/view-group.exception';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';

export const assertViewGroupFieldValuesAreAvailableOrThrow = ({
  flatViewGroupsToSave,
  flatViewGroupMaps,
}: {
  flatViewGroupsToSave: UniversalFlatViewGroup[];
  flatViewGroupMaps: Pick<FlatViewGroupMaps, 'byUniversalIdentifier'>;
}): void => {
  const savedUniversalIdentifiers = flatViewGroupsToSave.map(
    ({ universalIdentifier }) => universalIdentifier,
  );
  const resultingFlatViewGroups = [
    ...Object.values(flatViewGroupMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatViewGroup) =>
          !savedUniversalIdentifiers.includes(
            flatViewGroup.universalIdentifier,
          ) &&
          isFlatEntityActive({
            metadataName: 'viewGroup',
            flatEntity: flatViewGroup,
          }),
      ),
    ...flatViewGroupsToSave,
  ];

  for (const flatViewGroup of flatViewGroupsToSave) {
    const { universalIdentifier, viewUniversalIdentifier, fieldValue } =
      flatViewGroup;

    const isTaken = resultingFlatViewGroups.some(
      (otherFlatViewGroup) =>
        otherFlatViewGroup.universalIdentifier !== universalIdentifier &&
        otherFlatViewGroup.viewUniversalIdentifier ===
          viewUniversalIdentifier &&
        otherFlatViewGroup.fieldValue === fieldValue,
    );

    if (isTaken) {
      throw new ViewGroupException(
        `View ${viewUniversalIdentifier} already has a group for value "${fieldValue}"`,
        ViewGroupExceptionCode.INVALID_VIEW_GROUP_DATA,
        {
          userFriendlyMessage: msg`This view already has a group for this value`,
        },
      );
    }
  }
};
