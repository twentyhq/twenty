import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type ViewGroupDTO } from 'src/engine/metadata-modules/view-group/dtos/view-group.dto';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

export const fromFlatViewGroupToViewGroupDto = (
  flatViewGroup: FlatViewGroup,
): ViewGroupDTO => {
  const {
    createdAt,
    updatedAt,
    deletedAt: _deletedAt,
    overrides: _overrides,
    ...rest
  } = resolveEffectiveFlatEntity({
    metadataName: 'viewGroup',
    flatEntity: flatViewGroup,
  });

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
};
