import { isDefined } from 'twenty-shared/utils';

import { isFlatTriggerOfType } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-of-type.util';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

type TriggerSettingsByUniversalIdentifier = Partial<
  Record<string, Pick<UniversalFlatTrigger, 'type' | 'universalSettings'>>
>;

type ApplicationIdByUniversalIdentifierMaps =
  | {
      byUniversalIdentifier: Partial<Record<string, { applicationId: string }>>;
    }
  | undefined;

// A trigger names its object and watched fields in its settings, and they can belong to any application
export const getTriggerSettingsApplicationIds = ({
  triggerOperations,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  triggerOperations:
    | {
        flatEntityToCreate: TriggerSettingsByUniversalIdentifier;
        flatEntityToUpdate: TriggerSettingsByUniversalIdentifier;
      }
    | undefined;
  flatObjectMetadataMaps: ApplicationIdByUniversalIdentifierMaps;
  flatFieldMetadataMaps: ApplicationIdByUniversalIdentifierMaps;
}): string[] => {
  if (!isDefined(triggerOperations)) {
    return [];
  }

  const applicationIds = new Set<string>();

  for (const flatTrigger of [
    ...Object.values(triggerOperations.flatEntityToCreate),
    ...Object.values(triggerOperations.flatEntityToUpdate),
  ]) {
    if (
      !isDefined(flatTrigger) ||
      !isFlatTriggerOfType(flatTrigger, 'DATABASE_EVENT')
    ) {
      continue;
    }

    const {
      objectMetadataUniversalIdentifier,
      watchedFieldMetadataUniversalIdentifiers,
    } = flatTrigger.universalSettings;

    const referencedFlatEntities = [
      isDefined(objectMetadataUniversalIdentifier)
        ? flatObjectMetadataMaps?.byUniversalIdentifier[
            objectMetadataUniversalIdentifier
          ]
        : undefined,
      ...(watchedFieldMetadataUniversalIdentifiers ?? [])
        .filter(isDefined)
        .map(
          (fieldMetadataUniversalIdentifier) =>
            flatFieldMetadataMaps?.byUniversalIdentifier[
              fieldMetadataUniversalIdentifier
            ],
        ),
    ];

    for (const referencedFlatEntity of referencedFlatEntities) {
      if (isDefined(referencedFlatEntity)) {
        applicationIds.add(referencedFlatEntity.applicationId);
      }
    }
  }

  return [...applicationIds];
};
