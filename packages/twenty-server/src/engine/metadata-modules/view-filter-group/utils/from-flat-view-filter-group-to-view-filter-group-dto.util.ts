import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

export const fromFlatViewFilterGroupToViewFilterGroupDto = (
  flatViewFilterGroup: FlatViewFilterGroup,
): ViewFilterGroupDTO => {
  const {
    createdAt,
    updatedAt,
    deletedAt: _deletedAt,
    overrides: _overrides,
    universalOverrides: _universalOverrides,
    ...rest
  } = resolveEffectiveFlatEntity({
    metadataName: 'viewFilterGroup',
    flatEntity: flatViewFilterGroup,
  });

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
};
