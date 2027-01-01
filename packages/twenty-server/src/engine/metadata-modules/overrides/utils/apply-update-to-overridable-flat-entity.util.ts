import { isUndefined } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { LINKED_OVERRIDE_PROPERTIES_BY_METADATA_NAME } from 'src/engine/metadata-modules/overrides/constants/linked-override-properties-by-metadata-name.constant';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { fromOverridesToUniversalOverrides } from 'src/engine/metadata-modules/overrides/utils/from-overrides-to-universal-overrides.util';
import { isCallerOverridingEntity } from 'src/engine/metadata-modules/overrides/utils/is-caller-overriding-entity.util';
import { resolveEffectiveFlatEntity } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity.util';
import { sanitizeOverridableEntityInput } from 'src/engine/metadata-modules/overrides/utils/sanitize-overridable-entity-input.util';

type OverridableFlatEntityToUpdate = {
  applicationUniversalIdentifier: string;
  overrides: AuthoredOverrides<object> | null;
};

const pickDefinedProperties = ({
  record,
  properties,
}: {
  record: Record<string, unknown>;
  properties: readonly string[];
}): Record<string, unknown> =>
  Object.fromEntries(
    properties
      .filter((property) => !isUndefined(record[property]))
      .map((property) => [property, record[property]]),
  );

export const applyUpdateToOverridableFlatEntity = <
  TFlatEntity extends OverridableFlatEntityToUpdate,
>({
  metadataName,
  flatEntity,
  update,
  callerApplicationUniversalIdentifier,
  workspaceCustomApplicationUniversalIdentifier,
  relatedFlatEntityMaps,
}: {
  metadataName: 'viewFilter' | 'viewFilterGroup' | 'viewGroup' | 'viewSort';
  flatEntity: TFlatEntity;
  update: Partial<TFlatEntity>;
  callerApplicationUniversalIdentifier: string;
  workspaceCustomApplicationUniversalIdentifier: string;
  relatedFlatEntityMaps: Partial<
    Pick<AllFlatEntityMaps, 'flatFieldMetadataMaps' | 'flatViewFilterGroupMaps'>
  >;
}): TFlatEntity => {
  const updateRecord = pickDefinedProperties({
    record: update,
    properties: Object.keys(update),
  });
  const relationUniversalIdentifiers =
    resolveEntityRelationUniversalIdentifiers({
      metadataName,
      foreignKeyValues: updateRecord as Record<string, string | null>,
      flatEntityMaps: relatedFlatEntityMaps as AllFlatEntityMaps,
    });

  const shouldOverride = isCallerOverridingEntity({
    callerApplicationUniversalIdentifier,
    entityApplicationUniversalIdentifier:
      flatEntity.applicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
    isSystemSideEffect: false,
  });

  if (!shouldOverride) {
    return { ...flatEntity, ...updateRecord, ...relationUniversalIdentifiers };
  }

  const linkedProperties =
    LINKED_OVERRIDE_PROPERTIES_BY_METADATA_NAME[metadataName] ?? [];
  const linkedValues = linkedProperties.some(
    (property) => property in updateRecord,
  )
    ? pickDefinedProperties({
        record: {
          ...resolveEffectiveFlatEntity({ metadataName, flatEntity }),
          ...updateRecord,
        },
        properties: linkedProperties,
      })
    : {};

  const { overrides, updatedEditableProperties: columnProperties } =
    sanitizeOverridableEntityInput<
      typeof metadataName,
      Record<string, unknown>,
      Record<string, unknown>
    >({
      metadataName,
      existingFlatEntity: {
        ...flatEntity,
        overrides: flatEntity.overrides as AuthoredOverrides<
          Record<string, unknown>
        > | null,
      },
      updatedEditableProperties: { ...updateRecord, ...linkedValues },
      shouldOverride,
      callerApplicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    });

  const callerEntry = overrides?.[callerApplicationUniversalIdentifier];
  const completedOverrides =
    isDefined(callerEntry) &&
    linkedProperties.some((property) => property in callerEntry)
      ? {
          ...overrides,
          [callerApplicationUniversalIdentifier]: {
            ...callerEntry,
            ...linkedValues,
          },
        }
      : overrides;

  const updatedFlatEntity = {
    ...flatEntity,
    ...columnProperties,
    overrides: completedOverrides,
  };

  if (!('universalOverrides' in flatEntity)) {
    return updatedFlatEntity;
  }

  return {
    ...updatedFlatEntity,
    universalOverrides: fromOverridesToUniversalOverrides({
      metadataName,
      overrides: completedOverrides,
      resolveUniversalIdentifier: ({ relatedMetadataName, identifier }) =>
        relatedFlatEntityMaps[
          getMetadataFlatEntityMapsKey(
            relatedMetadataName,
          ) as keyof typeof relatedFlatEntityMaps
        ]?.universalIdentifierById[identifier],
    }),
  };
};
