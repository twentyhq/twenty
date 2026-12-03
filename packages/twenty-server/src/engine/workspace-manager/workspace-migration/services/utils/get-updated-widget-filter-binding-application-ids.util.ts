import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';

export const getUpdatedWidgetFilterBindingApplicationIds = ({
  updatedWidgetUniversalIdentifiers,
  flatPageLayoutFilterBindingMaps,
  flatPageLayoutFilterMaps,
  flatFieldMetadataMaps,
}: {
  updatedWidgetUniversalIdentifiers: string[];
} & Partial<
  Pick<
    AllFlatEntityMaps,
    | 'flatPageLayoutFilterBindingMaps'
    | 'flatPageLayoutFilterMaps'
    | 'flatFieldMetadataMaps'
  >
>): string[] => {
  if (
    updatedWidgetUniversalIdentifiers.length === 0 ||
    !isDefined(flatPageLayoutFilterBindingMaps)
  ) {
    return [];
  }

  const updatedWidgetIdentifiers = new Set(updatedWidgetUniversalIdentifiers);
  const applicationIds = new Set<string>();

  for (const binding of Object.values(
    flatPageLayoutFilterBindingMaps.byUniversalIdentifier,
  )) {
    if (
      !isDefined(binding) ||
      isDefined(binding.deletedAt) ||
      !updatedWidgetIdentifiers.has(binding.pageLayoutWidgetUniversalIdentifier)
    ) {
      continue;
    }

    applicationIds.add(binding.applicationId);

    const relatedEntities = [
      flatPageLayoutFilterMaps?.byUniversalIdentifier[
        binding.pageLayoutFilterUniversalIdentifier
      ],
      flatFieldMetadataMaps?.byUniversalIdentifier[
        binding.fieldMetadataUniversalIdentifier
      ],
      isDefined(binding.relationTargetFieldMetadataUniversalIdentifier)
        ? flatFieldMetadataMaps?.byUniversalIdentifier[
            binding.relationTargetFieldMetadataUniversalIdentifier
          ]
        : undefined,
    ];

    for (const relatedEntity of relatedEntities.filter(isDefined)) {
      applicationIds.add(relatedEntity.applicationId);
    }
  }

  return [...applicationIds];
};
