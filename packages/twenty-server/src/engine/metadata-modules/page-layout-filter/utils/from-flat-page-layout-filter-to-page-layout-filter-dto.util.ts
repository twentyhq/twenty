import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { type PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';

export const fromFlatPageLayoutFilterToPageLayoutFilterDto = (
  flatPageLayoutFilter: FlatPageLayoutFilter,
): PageLayoutFilterDTO => {
  const effectiveFlatPageLayoutFilter = resolveEffectiveFlatEntity({
    metadataName: 'pageLayoutFilter',
    flatEntity: flatPageLayoutFilter,
  });
  const { createdAt, updatedAt, deletedAt, ...rest } =
    effectiveFlatPageLayoutFilter;

  return {
    ...rest,
    createdAt: new Date(createdAt),
    updatedAt: new Date(updatedAt),
    deletedAt: deletedAt ? new Date(deletedAt) : null,
  };
};
