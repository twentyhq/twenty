import { isDefined } from 'twenty-shared/utils';

import { validatePageLayoutFilterBindingTarget } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/validators/utils/validate-page-layout-filter-binding-target.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { getPageLayoutFilterBindings } from 'src/engine/metadata-modules/page-layout-filter/utils/get-page-layout-filter-bindings.util';

type GetPageLayoutFilterBindingsArgs = Parameters<
  typeof getPageLayoutFilterBindings
>[0];

type ValidatePageLayoutFilterBindingTargetArgs = Parameters<
  typeof validatePageLayoutFilterBindingTarget
>[0];

export const getActivePageLayoutFilterBindingsWithValidTarget = ({
  filterIds,
  flatPageLayoutFilterBindingMaps,
  flatEntityMaps,
}: GetPageLayoutFilterBindingsArgs &
  Pick<ValidatePageLayoutFilterBindingTargetArgs, 'flatEntityMaps'>) =>
  getPageLayoutFilterBindings({ filterIds, flatPageLayoutFilterBindingMaps })
    .map((flatEntity) =>
      resolveEffectiveFlatEntity({
        metadataName: 'pageLayoutFilterBinding',
        flatEntity,
      }),
    )
    .filter(
      (binding) =>
        binding.isActive &&
        !isDefined(
          validatePageLayoutFilterBindingTarget({ binding, flatEntityMaps }),
        ),
    );
