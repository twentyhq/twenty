import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';

export const fromFlatViewFilterToViewFilterDto = (
  flatViewFilter: FlatViewFilter,
): ViewFilterDTO => {
  const {
    createdAt,
    updatedAt,
    deletedAt: _deletedAt,
    overrides: _overrides,
    universalOverrides: _universalOverrides,
    ...rest
  } = resolveEffectiveFlatEntity({
    metadataName: 'viewFilter',
    flatEntity: flatViewFilter,
  });

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
  };
};
