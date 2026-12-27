import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

export const fromFlatViewSortToViewSortDto = (
  flatViewSort: FlatViewSort,
): ViewSortDTO => {
  const {
    createdAt,
    updatedAt,
    deletedAt: _deletedAt,
    overrides: _overrides,
    universalOverrides: _universalOverrides,
    ...rest
  } = resolveEffectiveFlatEntity({
    metadataName: 'viewSort',
    flatEntity: flatViewSort,
  });

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
};
