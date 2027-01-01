import { isUndefined } from '@sniptt/guards';
import fastDeepEqual from 'fast-deep-equal';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type SyncableFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-from.type';
import { ALL_OVERRIDABLE_UNIVERSAL_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/all-overridable-universal-properties-by-metadata-name.constant';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { isFlatEntityActive } from 'src/engine/metadata-modules/overrides/utils/is-flat-entity-active.util';

export type ReusableFlatEntity = SyncableFlatEntity & {
  applicationUniversalIdentifier: string;
  isActive: boolean;
  overrides: AuthoredOverrides<object> | null;
  isSystemSideEffect?: boolean;
};

const buildReactivatedFlatEntity = <TFlatEntity extends ReusableFlatEntity>({
  metadataName,
  removedFlatEntity,
  flatEntityToCreate,
  workspaceCustomApplicationUniversalIdentifier,
  propertiesToOverwrite,
}: {
  metadataName: AllMetadataName;
  removedFlatEntity: TFlatEntity;
  flatEntityToCreate: object;
  workspaceCustomApplicationUniversalIdentifier: string;
  propertiesToOverwrite: string[];
}): TFlatEntity => {
  const removedRecord = new Map<string, unknown>(
    Object.entries(removedFlatEntity),
  );
  const createdRecord = new Map<string, unknown>(
    Object.entries(flatEntityToCreate),
  );
  const overridesProperty = removedRecord.has('universalOverrides')
    ? 'universalOverrides'
    : 'overrides';

  const workspaceEntry = ALL_OVERRIDABLE_UNIVERSAL_PROPERTIES_BY_METADATA_NAME[
    metadataName
  ]
    .map((property) => [property, createdRecord.get(property)] as const)
    .filter(
      ([property, value]) =>
        !isUndefined(value) &&
        !fastDeepEqual(value, removedRecord.get(property) ?? null),
    );
  const otherEntries = Object.entries(
    removedRecord.get(overridesProperty) ?? {},
  ).filter(
    ([author]) => author !== workspaceCustomApplicationUniversalIdentifier,
  );
  const entries = [
    ...otherEntries,
    ...(isNonEmptyArray(workspaceEntry)
      ? [
          [
            workspaceCustomApplicationUniversalIdentifier,
            Object.fromEntries(workspaceEntry),
          ],
        ]
      : []),
  ];

  return {
    ...removedFlatEntity,
    ...Object.fromEntries(
      propertiesToOverwrite.map((property) => [
        property,
        createdRecord.get(property) ?? null,
      ]),
    ),
    [overridesProperty]: isNonEmptyArray(entries)
      ? Object.fromEntries(entries)
      : null,
    updatedAt: new Date().toISOString(),
  };
};

// A removed application element still holds its unique key, so recreating it must reuse it
export const reuseRemovedFlatEntities = <
  TFlatEntity extends ReusableFlatEntity,
  TFlatEntityToCreate extends { universalIdentifier: string },
>({
  metadataName,
  flatEntitiesToCreate,
  flatEntityMaps,
  removedUniversalIdentifiers = [],
  isSameElement,
  workspaceCustomApplicationUniversalIdentifier,
  propertiesToOverwrite = [],
}: {
  metadataName: AllMetadataName;
  flatEntitiesToCreate: TFlatEntityToCreate[];
  flatEntityMaps: FlatEntityMaps<TFlatEntity>;
  removedUniversalIdentifiers?: string[];
  isSameElement: (
    flatEntityToCreate: NoInfer<TFlatEntityToCreate>,
    removedFlatEntity: NoInfer<TFlatEntity>,
  ) => boolean;
  workspaceCustomApplicationUniversalIdentifier: string;
  propertiesToOverwrite?: (keyof TFlatEntity &
    keyof TFlatEntityToCreate &
    string)[];
}): {
  flatEntitiesToCreate: TFlatEntityToCreate[];
  flatEntitiesToReactivate: TFlatEntity[];
  resultingUniversalIdentifiers: string[];
} => {
  const reusableFlatEntities = Object.values(
    flatEntityMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatEntity) =>
        isCallerOverridingEntity({
          callerApplicationUniversalIdentifier:
            workspaceCustomApplicationUniversalIdentifier,
          entityApplicationUniversalIdentifier:
            flatEntity.applicationUniversalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
          isSystemSideEffect: flatEntity.isSystemSideEffect ?? false,
        }) &&
        (removedUniversalIdentifiers.includes(flatEntity.universalIdentifier) ||
          !isFlatEntityActive({ metadataName, flatEntity })),
    );
  const remainingFlatEntitiesToCreate: TFlatEntityToCreate[] = [];
  const flatEntitiesToReactivate = new Map<string, TFlatEntity>();
  const resultingUniversalIdentifiers: string[] = [];

  for (const flatEntityToCreate of flatEntitiesToCreate) {
    const removedFlatEntity = reusableFlatEntities.find(
      (flatEntity) =>
        !flatEntitiesToReactivate.has(flatEntity.universalIdentifier) &&
        isSameElement(flatEntityToCreate, flatEntity),
    );

    resultingUniversalIdentifiers.push(
      (removedFlatEntity ?? flatEntityToCreate).universalIdentifier,
    );

    if (!isDefined(removedFlatEntity)) {
      remainingFlatEntitiesToCreate.push(flatEntityToCreate);
      continue;
    }

    flatEntitiesToReactivate.set(
      removedFlatEntity.universalIdentifier,
      buildReactivatedFlatEntity({
        metadataName,
        removedFlatEntity,
        flatEntityToCreate,
        workspaceCustomApplicationUniversalIdentifier,
        propertiesToOverwrite,
      }),
    );
  }

  return {
    flatEntitiesToCreate: remainingFlatEntitiesToCreate,
    flatEntitiesToReactivate: [...flatEntitiesToReactivate.values()],
    resultingUniversalIdentifiers,
  };
};
